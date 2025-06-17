import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";

// import MainLayout from "./layouts/MainLayout";

import LoadingScreen from "./pages/LoadingPage/LoadingPage";
// import LandingPage  from "./pages/LandingPage/LandingPage";
//Lazy loading page components
const LandingPage = lazy(() => import("./pages/LandingPage/LandingPage"));
// const HomePage = lazy(() => import("./pages/HomePage/HomePage"));
// const Chatbot = lazy(() => import("./pages/ChatWindowPage/ChatWindowPage"));
// const ChatHistoryPage = lazy(() => import("./pages/ChatHistoryPage/ChatHistoryPage"));

function App() {
  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={
            <Suspense fallback={<LoadingScreen />}>
              <LandingPage />
            </Suspense>
          }
        />
        {/* <Route
          path="/home"
          element={
            <MainLayout>
              <Suspense fallback={<LoadingScreen />}>
                <HomePage />
              </Suspense>
            </MainLayout>
          }
        />
        <Route
          path="/chatbot"
          element={
            <MainLayout>
              <Suspense fallback={<LoadingScreen />}>
                <Chatbot />
              </Suspense>
            </MainLayout>
          }
        />
        <Route
          path="/chat-history"
          element={
            <MainLayout>
              <Suspense fallback={<LoadingScreen />}>
                <ChatHistoryPage />
              </Suspense>
            </MainLayout>
          }
        /> */}
      </Routes>
    </Router>
  );
}

export default App
