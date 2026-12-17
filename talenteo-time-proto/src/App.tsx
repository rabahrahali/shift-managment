import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import AppShell from './components/AppShell/AppShell';
import Toaster from './components/Toaster';
import { useFailModeSync } from './hooks/useFailMode';
import PlanningPage from './features/planning/PlanningPage';
import ModelsPage from './features/models/ModelsPage';
import ModelEditorPage from './features/models/ModelEditorPage';
import ShiftsPage from './features/shifts/ShiftsPage';
import KitchenSinkPage from './features/kitchen/KitchenSinkPage';
import MyPlanningPage from './features/me/MyPlanningPage';
import EmployeesPage from './features/employees/EmployeesPage';
import EmployeeProfilePage from './features/employees/profile/EmployeeProfilePage';

/** Remount the editor when moving between models (new, duplicate, edit). */
function ModelEditorRoute() {
  const { pathname, search } = useLocation();
  return <ModelEditorPage key={pathname + search} />;
}

export default function App() {
  useFailModeSync();
  return (
    <>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/planning" element={<PlanningPage />} />
          <Route path="/modeles" element={<ModelsPage />} />
          <Route path="/modeles/nouveau" element={<ModelEditorRoute />} />
          <Route path="/modeles/:id" element={<ModelEditorRoute />} />
          <Route path="/horaires" element={<ShiftsPage />} />
          <Route path="/employes" element={<EmployeesPage />} />
          <Route path="/employes/:id" element={<EmployeeProfilePage />} />
          <Route path="/mon-planning" element={<MyPlanningPage />} />
          <Route path="/kitchen-sink" element={<KitchenSinkPage />} />
          <Route path="*" element={<Navigate to="/planning" replace />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}
