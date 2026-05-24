import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '@/components/Layout';
import ChatPage from '@/pages/ChatPage';
import RouterPage from '@/pages/RouterPage';
import StatsPage from '@/pages/StatsPage';
import AdminStats from '@/pages/AdminStats';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<ChatPage />} />
          <Route path="/router" element={<RouterPage />} />
          <Route path="/stats" element={<StatsPage />} />
          <Route path="/admin/stats" element={<AdminStats />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
