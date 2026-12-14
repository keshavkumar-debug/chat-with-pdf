import { useEffect, useState } from "react";
import {
  FileText, Upload, Send, LogOut, Plus,
  MessageSquare, LoaderCircle
} from "lucide-react";

import API from "./services/api";
import "./App.css";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [isSignup, setIsSignup] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [pdfs, setPdfs] = useState([]);
  const [selectedPDF, setSelectedPDF] = useState(null);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load PDFs after login
  useEffect(() => {
    if (token) loadPDFs();
  }, [token]);

  // Login and signup
  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";

      const payload = isSignup
        ? { name, email, password }
        : { email, password };

      const response = await API.post(endpoint, payload);

      localStorage.setItem("token", response.data.token);
      setToken(response.data.token);

    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed");
    }
  };

  // Get uploaded PDFs
  const loadPDFs = async () => {
    try {
      const response = await API.get("/pdf");

      const list = Array.isArray(response.data)
        ? response.data
        : response.data.pdfs || [];

      setPdfs(list);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load PDFs");
    }
  };

  // Upload and process PDF
  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("pdf", file);

      const uploadResponse = await API.post(
        "/pdf/upload",
        formData
      );

      const pdfId =
        uploadResponse.data.pdf?._id ||
        uploadResponse.data.pdfId ||
        uploadResponse.data._id;

      if (!pdfId) {
        throw new Error("Upload response did not contain a PDF ID");
      }

      // Extract PDF text
      await API.post(`/pdf/${pdfId}/extract`);

      // Create text chunks
      await API.post(`/pdf/${pdfId}/chunk`);

      // Generate embeddings
      await API.post(`/pdf/${pdfId}/embeddings`);

      await loadPDFs();

      const uploadedPDF = await API.get("/pdf");

      const list = Array.isArray(uploadedPDF.data)
        ? uploadedPDF.data
        : uploadedPDF.data.pdfs || [];

      const newPDF = list.find(
        (pdf) => pdf._id === pdfId
      );

      if (newPDF) selectPDF(newPDF);

      alert("PDF uploaded and processed successfully!");

    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "PDF processing failed"
      );
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  // Select a PDF and load its chat
  const selectPDF = async (pdf) => {
  setSelectedPDF(pdf);
  setMessages([]);
  setError("");

  try {
    const response = await API.get(`/pdf/${pdf._id}/chat`);

    setMessages(response.data.messages || []);
  } catch (err) {
    setError("Unable to load chat history");
  }
};

  // Ask question
  const handleAsk = async (e) => {
    e.preventDefault();

    if (!question.trim() || !selectedPDF || loading) return;

    const userQuestion = question.trim();

    setMessages((prev) => [
      ...prev,
      { role: "user", content: userQuestion }
    ]);

    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const response = await API.post(
        `/pdf/${selectedPDF._id}/chat`,
        { question: userQuestion }
      );

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.data.answer
        }
      ]);

    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to generate answer"
      );
    } finally {
      setLoading(false);
    }
  };

  // Load previous chat
  const loadHistory = async () => {
    if (!selectedPDF) return;

    try {
      const response = await API.get("/pdf");

      const list = Array.isArray(response.data)
        ? response.data
        : response.data.pdfs || [];

      const currentPDF = list.find(
        (pdf) => pdf._id === selectedPDF._id
      );

      if (!currentPDF) return;

      // Your backend currently stores one chat per PDF.
      // Use the chat ID returned by the chat endpoint if available.
      setError("Use the chat history endpoint with the saved chat ID.");
    } catch (err) {
      setError("Unable to load chat history");
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setPdfs([]);
    setSelectedPDF(null);
    setMessages([]);
  };

  // Authentication screen
  if (!token) {
    return (
      <div className="auth-page">
        <form className="auth-card" onSubmit={handleAuth}>
          <FileText size={40} />

          <h1>Chat With PDF</h1>
          <p>Upload documents and ask questions using AI.</p>

          {isSignup && (
            <input
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && <p className="error">{error}</p>}

          <button type="submit">
            {isSignup ? "Create Account" : "Login"}
          </button>

          <p>
            {isSignup ? "Already registered?" : "New user?"}
            <span onClick={() => setIsSignup(!isSignup)}>
              {isSignup ? " Login" : " Sign Up"}
            </span>
          </p>
        </form>
      </div>
    );
  }

  // Main application
  return (
    <div className="app">

      <aside className="sidebar">
        <h2><FileText /> PDF Chat</h2>

        <label className="upload-button">
          <Upload size={18} />
          Upload PDF
          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleUpload}
            hidden
            disabled={loading}
          />
        </label>

        <h3>Your Documents</h3>

        {pdfs.map((pdf) => (
          <button
            className={`pdf-item ${
              selectedPDF?._id === pdf._id ? "active" : ""
            }`}
            key={pdf._id}
            onClick={() => selectPDF(pdf)}
          >
            <FileText size={17} />
            <span>{pdf.originalName}</span>
          </button>
        ))}

        <div className="sidebar-bottom">
          <button onClick={logout}>
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <main className="chat-area">
        <header>
          <div>
            <h2>
              {selectedPDF
                ? selectedPDF.originalName
                : "Welcome to Chat With PDF"}
            </h2>
            <p>Ask questions about your uploaded documents.</p>
          </div>
        </header>

        {error && <p className="error">{error}</p>}

        {!selectedPDF ? (
          <div className="welcome">
            <FileText size={60} />
            <h2>Start a conversation with your PDF</h2>
            <p>Upload a PDF document to get started.</p>
          </div>
        ) : (
          <>
            <section className="messages">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`message ${message.role}`}
                >
                  <strong>
                    {message.role === "user" ? "You" : "AI Assistant"}
                  </strong>
                  <p>{message.content}</p>
                </div>
              ))}

              {loading && (
                <p className="loading">
                  <LoaderCircle className="spin" size={18} />
                  Processing...
                </p>
              )}
            </section>

            <form className="chat-input" onSubmit={handleAsk}>
              <input
                placeholder="Ask something about your PDF..."
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={loading}
              />

              <button disabled={loading || !question.trim()}>
                <Send size={20} />
              </button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}

export default App;