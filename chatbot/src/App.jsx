import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";

import MainLayout from "./layouts/MainLayout";

import LoadingScreen from "./pages/LoadingPage/LoadingPage";
import ProtectedRoutes from "./features/auth/utils/ProtectedRoutes";

import { AuthProvider } from "./features/auth/context/AuthContext";
//Lazy loading page components
const LandingPage = lazy(() => import("./pages/LandingPage/LandingPage"));
const HomePage = lazy(() => import("./pages/HomePage/HomePage"));
const Chatbot = lazy(() => import("./pages/ChatWindowPage/ChatWindowPage"));
// const ChatHistoryPage = lazy(() => import("./pages/ChatHistoryPage/ChatHistoryPage"));

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route
            path="/login"
            element={
              <Suspense fallback={<LoadingScreen />}>
                <LandingPage />
              </Suspense>
            }
          />

          <Route element={<ProtectedRoutes />}>
            <Route
              path="/"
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
            {/* <Route
            path="/chat-history"
            element={
              <MainLayout>
                <Suspense fallback={<LoadingScreen />}>
                  <ChatHistoryPage />
                </Suspense>
              </MainLayout>
            }
          /> */}

          </Route>


        </Routes>
      </Router>
    </AuthProvider>

  );
}

export default App
