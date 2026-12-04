import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PatientPortalPage from './pages/patient/PatientPortalPage.jsx';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PatientPortalPage />} />
        {/* Future patient and doctor module routes will be mounted here */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
