import base64
import json
import os
import sys
from pathlib import Path

os.environ["TF_CPP_MIN_LOG_LEVEL"] = "3"

import cv2
import numpy as np
import tensorflow as tf

ROOT_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = ROOT_DIR / "brain_tumor_ct_model.keras"
JSON_START_MARKER = "__MEDICHAIN_JSON_START__"
JSON_END_MARKER = "__MEDICHAIN_JSON_END__"


def describe_anatomical_region(norm_x: float, norm_y: float) -> str:
    """Return a readable cerebral quadrant description from normalized centroid coords."""
    if norm_y < 0.36:
        vertical = "anterior"
    elif norm_y > 0.64:
        vertical = "posterior"
    else:
        vertical = "middle"

    if norm_x < 0.42:
        horizontal = "left"
    elif norm_x > 0.58:
        horizontal = "right"
    else:
        horizontal = "central"

    if horizontal == "central":
        return f"Region detected at {vertical}-central cerebrum."
    return f"Region detected at {vertical}-{horizontal} cerebrum."


def encode_image_data_url(bgr_image: np.ndarray) -> str:
    """Encode a BGR OpenCV image as a base64 PNG data URL."""
    ok, buffer = cv2.imencode(".png", bgr_image)
    if not ok:
        raise RuntimeError("Failed to encode image buffer.")
    b64 = base64.b64encode(buffer.tobytes()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def build_gradcam_engine():
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file not found at: {MODEL_PATH}")

    model = tf.keras.models.load_model(str(MODEL_PATH))

    rescaling_layer = model.get_layer("rescaling")
    base_model = model.get_layer("mobilenetv2_1.00_224")
    gap_layer = model.get_layer("global_average_pooling2d")
    dropout_layer = model.get_layer("dropout")
    output_layer = model.get_layer("tumor_probability")

    target_conv_layer = base_model.get_layer("out_relu")
    backbone_feature_extractor = tf.keras.Model(
        inputs=base_model.inputs,
        outputs=target_conv_layer.output,
    )

    output_weights, output_bias = output_layer.get_weights()
    output_weights = tf.constant(output_weights, dtype=tf.float32)
    output_bias = tf.constant(output_bias, dtype=tf.float32)

    def generate_gradcam(img_tensor: np.ndarray):
        x_scaled = rescaling_layer(img_tensor)
        with tf.GradientTape() as tape:
            conv_outputs = backbone_feature_extractor(x_scaled)
            tape.watch(conv_outputs)

            pooled = gap_layer(conv_outputs)
            dropped = dropout_layer(pooled, training=False)
            logit = tf.matmul(dropped, output_weights) + output_bias

            raw_prob = float(tf.sigmoid(logit)[0][0])
            is_tumor = raw_prob >= 0.5
            target_score = logit[0][0] if is_tumor else -logit[0][0]

        grads = tape.gradient(target_score, conv_outputs)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        conv_map = conv_outputs[0]
        heatmap = conv_map @ pooled_grads[..., tf.newaxis]
        heatmap = tf.squeeze(heatmap)
        heatmap = tf.maximum(heatmap, 0)
        max_val = tf.math.reduce_max(heatmap)
        if max_val > 0:
            heatmap = heatmap / (max_val + 1e-10)

        return heatmap.numpy(), raw_prob, is_tumor

    return generate_gradcam


def analyze_scan(image_path: Path, original_filename: str) -> dict:
    raw_img = cv2.imread(str(image_path), cv2.IMREAD_COLOR)
    if raw_img is None:
        raise ValueError(f"Could not read uploaded image: {image_path}")

    orig_h, orig_w = raw_img.shape[:2]
    img_rgb = cv2.cvtColor(raw_img, cv2.COLOR_BGR2RGB)
    img_resized = cv2.resize(img_rgb, (224, 224))
    img_tensor = np.expand_dims(img_resized.astype(np.float32), axis=0)

    generate_gradcam = build_gradcam_engine()
    heatmap, raw_prob, is_tumor = generate_gradcam(img_tensor)

    confidence = round((raw_prob if is_tumor else 1.0 - raw_prob) * 100, 2)
    tumor_score = round(raw_prob * 100, 2)
    prediction = "Tumor" if is_tumor else "Healthy"

    heatmap_scaled = cv2.resize(heatmap, (orig_w, orig_h))
    heatmap_uint8 = np.uint8(255 * heatmap_scaled)
    color_map = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
    overlay_img = cv2.addWeighted(raw_img, 0.65, color_map, 0.35, 0)

    rois = []
    if is_tumor:
        peak_val = int(np.max(heatmap_uint8))
        cutoff = int(peak_val * 0.75) if peak_val > 50 else 50
        _, binary_mask = cv2.threshold(heatmap_uint8, cutoff, 255, cv2.THRESH_BINARY)

        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
        cleaned_mask = cv2.morphologyEx(binary_mask, cv2.MORPH_OPEN, kernel)
        cleaned_mask = cv2.morphologyEx(cleaned_mask, cv2.MORPH_DILATE, kernel)

        contours, _ = cv2.findContours(
            cleaned_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE
        )

        valid_boxes = []
        for cnt in contours:
            area = cv2.contourArea(cnt)
            if area > 150:
                x, y, w, h = cv2.boundingRect(cnt)
                valid_boxes.append((area, x, y, w, h))

        valid_boxes.sort(key=lambda item: item[0], reverse=True)

        if not valid_boxes:
            max_y, max_x = np.unravel_index(np.argmax(heatmap_uint8), heatmap_uint8.shape)
            box_w = max(int(orig_w * 0.28), 32)
            box_h = max(int(orig_h * 0.28), 32)
            x = max(0, min(orig_w - box_w, int(max_x) - box_w // 2))
            y = max(0, min(orig_h - box_h, int(max_y) - box_h // 2))
            valid_boxes.append((box_w * box_h, x, y, box_w, box_h))

        for idx, (_area, x, y, w, h) in enumerate(valid_boxes, start=1):
            cx = x + w // 2
            cy = y + h // 2
            norm_cx = cx / max(orig_w, 1)
            norm_cy = cy / max(orig_h, 1)
            rois.append(
                {
                    "id": idx,
                    "label": "Detection Area",
                    "originX": int(cx),
                    "originY": int(cy),
                    "bbox": {
                        "x": int(x),
                        "y": int(y),
                        "width": int(w),
                        "height": int(h),
                        "xPct": round((x / max(orig_w, 1)) * 100, 2),
                        "yPct": round((y / max(orig_h, 1)) * 100, 2),
                        "wPct": round((w / max(orig_w, 1)) * 100, 2),
                        "hPct": round((h / max(orig_h, 1)) * 100, 2),
                        "centerXPct": round(norm_cx * 100, 2),
                        "centerYPct": round(norm_cy * 100, 2),
                    },
                    "regionDescription": describe_anatomical_region(norm_cx, norm_cy),
                }
            )

        tumor_confidence = round(raw_prob * 100, 1)
        diagnosis_status = "Pathology Detected (Refer to Specialist)"
        clinical_note = (
            f"AI-assisted screening detected tumor markers ({confidence:.1f}% model confidence, "
            f"tumor probability {tumor_score:.1f}%). Under clinical review."
        )
        risk_category = (
            "High Tumor Confidence"
            if tumor_confidence >= 75
            else "Moderate Tumor Confidence"
        )
        wellness_steps = [
            "Schedule neurology / radiology specialist consultation promptly",
            "Share DICOM / original CT series with your reviewing clinician",
            "Monitor and log any headache, vision, or balance symptoms",
        ]
    else:
        tumor_confidence = round(raw_prob * 100, 1)
        diagnosis_status = "Healthy — No Pathology Detected"
        clinical_note = (
            f"AI-assisted screening found no tumor signatures ({confidence:.1f}% model confidence, "
            f"tumor probability {tumor_score:.1f}%)."
        )
        risk_category = "Low Tumor Likelihood"
        wellness_steps = [
            "Maintain current balanced diet",
            "Log follow-up blood pressure in 14 days",
            "Schedule routine checkup in 90 days.",
        ]

    return {
        "scan": {
            "fileName": original_filename,
            "uploadStatus": "Successfully uploaded & analyzed",
            "width": int(orig_w),
            "height": int(orig_h),
            "originalImageUrl": encode_image_data_url(raw_img),
            "heatmapImageUrl": encode_image_data_url(overlay_img),
        },
        "analysis": {
            "prediction": prediction,
            "confidence": confidence,
            "tumorProbability": tumor_score,
            "diagnosisStatus": diagnosis_status,
            "clinicalNote": clinical_note,
            "rois": rois,
        },
        "assessment": {
            "tumorConfidence": tumor_confidence,
            "riskCategory": risk_category,
            "wellnessSteps": wellness_steps,
        },
    }


def main():
    if len(sys.argv) < 2:
        raise ValueError("Usage: analyze_api.py <image_path> [original_filename]")

    image_path = Path(sys.argv[1])
    original_filename = sys.argv[2] if len(sys.argv) >= 3 else image_path.name

    result = analyze_scan(image_path, original_filename)
    print(JSON_START_MARKER)
    print(json.dumps(result))
    print(JSON_END_MARKER)


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(
            json.dumps({"error": str(exc)}),
            file=sys.stderr,
        )
        sys.exit(1)
