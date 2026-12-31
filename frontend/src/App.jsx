import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import BookViewerPage from './pages/BookViewerPage';
import { fetchCategories } from './api/client';

export default function App() {
  const [categories, setCategories] = useState([]);
  const [totalRegulations, setTotalRegulations] = useState(29);

  useEffect(() => {
    fetchCategories()
      .then((data) => {
        setCategories(data.categories || []);
        setTotalRegulations(data.totalRegulations || 29);
      })
      .catch(() => {});
  }, []);

  return (
    <Routes>
      <Route
        path="/"
        element={<HomePage categories={categories} totalRegulations={totalRegulations} />}
      />
      <Route path="/kategori/:slug" element={<CategoryPage categories={categories} />} />
      <Route path="/buku/:slug" element={<BookViewerPage categories={categories} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
