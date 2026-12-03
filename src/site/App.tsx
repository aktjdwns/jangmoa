import { HashRouter, Route, Routes } from 'react-router-dom';
import { Home } from './pages/Home';
import { AppProvider } from './store';

export function App() {
  return (
    <HashRouter>
      <AppProvider>
        <Routes>
          <Route path="/" element={<Home />} />
        </Routes>
      </AppProvider>
    </HashRouter>
  );
}
