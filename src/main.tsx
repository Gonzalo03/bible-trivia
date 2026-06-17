import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import './index.css';
import HomeScreen from './presentation/screens/HomeScreen';
import RoomScreen from './presentation/screens/RoomScreen';
import GameScreen from './presentation/screens/GameScreen';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/room/:roomId" element={<RoomScreen />} />
        <Route path="/game/:roomId" element={<GameScreen />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);
