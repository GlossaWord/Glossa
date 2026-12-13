import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import { OfflineBar } from "./components/OfflineBar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import LessonGate from "./pages/LessonGate";
import OwnDeck from "./pages/OwnDeck";
import OwnSets from "./pages/OwnSets";
import Settings from "./pages/Settings";
import PracticeRun from "./pages/PracticeRun";
import PracticeLessons from "./pages/PracticeLessons";
import QuizLessons from "./pages/QuizLessons";
import Register from "./pages/Register";
import VocabDeck from "./pages/VocabDeck";
import VocabSets from "./pages/VocabSets";

function Private({ children }: { children: ReactNode }) {
  return useAuth().signedIn ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { email } = useAuth();
  return (
    <>
    <OfflineBar />
    {/* Keyed by account: switching accounts in any tab remounts every view and aborts its reads. */}
    <Routes key={email.toLowerCase()}>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/quiz" element={<Private><QuizLessons /></Private>} />
      <Route path="/quiz/:mode/:n" element={<Private><LessonGate /></Private>} />
      <Route path="/vocabulary" element={<Private><VocabSets /></Private>} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/vocabulary/own" element={<Private><OwnSets /></Private>} />
      <Route path="/vocabulary/own/:id" element={<Private><OwnDeck /></Private>} />
      <Route path="/vocabulary/sets/:id" element={<Private><VocabDeck /></Private>} />
      <Route path="/practice" element={<Private><PracticeLessons /></Private>} />
      <Route path="/practice/:n" element={<Private><PracticeRun /></Private>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  );
}
