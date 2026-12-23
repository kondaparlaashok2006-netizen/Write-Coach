import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Icon from './components/Icon.jsx';
import Editor from './pages/Editor.jsx';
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

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Editor />} />
        <Route path="/editor" element={<Editor />} />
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
