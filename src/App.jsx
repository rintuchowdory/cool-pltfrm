import { QueryClientProvider } from '@tanstack/react-query';
import { queryClientInstance } from '@/lib/query-client';
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import Layout from './Layout.jsx';
import Games from './pages/Games';
import Friends from './pages/Friends';
import Chat from './pages/Chat';
import Videos from './pages/Videos';
import Community from './pages/Community';
import Home from './pages/Home';
import Profile from './pages/Profile';

const PAGES = { Games, Friends, Chat, Videos, Community, Home, Profile };

function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <Router>
        <Routes>
          <Route path="/" element={<Layout><Home /></Layout>} />
          {Object.entries(PAGES).map(([name, Page]) => (
            <Route
              key={name}
              path={`/${name.toLowerCase()}`}
              element={<Layout currentPageName={name}><Page /></Layout>}
            />
          ))}
        </Routes>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
