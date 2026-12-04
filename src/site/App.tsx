import { HashRouter, Route, Routes } from 'react-router-dom';
import { Detail } from './pages/Detail';
import { Home } from './pages/Home';
import { LikedPage } from './pages/Liked';
import { LoginPage } from './pages/Login';
import { ProfilePage } from './pages/Profile';
import { WeightsPage } from './pages/Weights';
import { AppProvider } from './store';

export function App() {
  return (
    <HashRouter>
      <AppProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/s/:id" element={<Detail />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/liked" element={<LikedPage />} />
          <Route path="/weights" element={<WeightsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </AppProvider>
    </HashRouter>
  );
}
