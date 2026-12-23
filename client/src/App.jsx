import { Link, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Icon from './components/Icon.jsx';
import { useStore } from './lib/store.jsx';
import Login from './pages/Login.jsx';
import Editor from './pages/Editor.jsx';
import Translator from './pages/Translator.jsx';
import Learn from './pages/Learn.jsx';
import Tools from './pages/Tools.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ClassPage from './pages/ClassPage.jsx';
import TeacherPage from './pages/TeacherPage.jsx';

function NotFound() {
  return (
    <div className="card empty-card">
      <span className="empty-icon" aria-hidden="true">
        <Icon name="alert" size={22} />
      </span>
      <h2>Page not found</h2>
      <p className="muted">That page does not exist. Let’s get you back to your writing.</p>
      <Link to="/" className="btn btn-primary">
        Go to the Editor
      </Link>
    </div>
  );
}

/** Only logged-in users and guests who chose “Continue without login” get past the login page. */
function RequireAccess({ children }) {
  const { isLoggedIn, guest } = useStore();
  if (!isLoggedIn && !guest) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAccess>
            <Layout />
          </RequireAccess>
        }
      >
        <Route path="/" element={<Editor />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/translator" element={<Translator />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/tools" element={<Tools />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/class" element={<ClassPage />} />
        <Route path="/teacher" element={<TeacherPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
