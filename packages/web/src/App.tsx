import type { ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import Home from "./pages/Home";
import Login from "./pages/Login";
import LessonGate from "./pages/LessonGate";
import Placeholder from "./pages/Placeholder";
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
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/quiz" element={<Private><QuizLessons /></Private>} />
      <Route path="/quiz/:mode/:n" element={<Private><LessonGate /></Private>} />
      <Route path="/vocabulary" element={<Private><VocabSets /></Private>} />
      <Route path="/vocabulary/sets/:id" element={<Private><VocabDeck /></Private>} />
      <Route path="/practice" element={<Private><PracticeLessons /></Private>} />
      <Route path="/practice/:n" element={<Private><PracticeRun /></Private>} />
      {["settings", "vocabulary/own"].map((p) => (
        <Route key={p} path={`/${p}`} element={<Private><Placeholder title={p.split("/")[0]} /></Private>} />
      ))}
    </Routes>
  );
}
