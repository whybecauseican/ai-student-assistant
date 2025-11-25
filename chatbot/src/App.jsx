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
const ChatHistoryPage = lazy(() => import("./pages/ChatHistoryPage/ChatHistoryPage"));
const BookmarksPage = lazy(() => import("./pages/BookmarksPage/BookmarksPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboard/AdminDashboard"));
const AdminCachePage = lazy(() => import("./pages/AdminCache/AdminCache"));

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
              path="/chatbot/:convoId"
              element={
                <MainLayout>
                  <Suspense fallback={<LoadingScreen />}>
                    <Chatbot />
                  </Suspense>
                </MainLayout>
              }
            /> */}
            <Route
              path="/chat-history"
              element={
                <MainLayout>
                  <Suspense fallback={<LoadingScreen />}>
                    <ChatHistoryPage />
                  </Suspense>
                </MainLayout>
              }
            />
            <Route
              path="/bookmarks"
              element={
                <MainLayout>
                  <Suspense fallback={<LoadingScreen />}>
                    <BookmarksPage />
                  </Suspense>
                </MainLayout>
              }
            />

            <Route
              path="/admin"
              element={
                <MainLayout>
                  <Suspense fallback={<LoadingScreen />}>
                    <AdminDashboardPage />
                  </Suspense>
                </MainLayout>
              }
            />

            <Route
              path="/admin/cache"
              element={
                <MainLayout>
                  <Suspense fallback={<LoadingScreen />}>
                    <AdminCachePage />
                  </Suspense>
                </MainLayout>
              }
            />



          </Route>


        </Routes>
      </Router>
    </AuthProvider>

  );
}

export default App
