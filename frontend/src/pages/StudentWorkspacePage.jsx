import { Link } from 'react-router-dom';
import BrandMark from '../components/BrandMark';
import StudentWorkspace from '../components/StudentWorkspace';
import useAuth from '../context/useAuth';
export default function StudentWorkspacePage() {
    const { user } = useAuth();
    if (!user)
        return null;
    return (<main className="profile-page">
      <header className="profile-topbar">
        <Link className="brand" to="/">
          <BrandMark />
          <span className="brand-wordmark">Campus<span>Sphere</span></span>
        </Link>
        <Link className="secondary-button workspace-profile-link" to="/profile">My profile</Link>
      </header>
      <section className="profile-layout workspace-page-layout">
        <Link className="back-link" to="/">Back to home</Link>
        <StudentWorkspace userId={user.id}/>
      </section>
    </main>);
}
