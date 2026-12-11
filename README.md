# DocuMind: AI Document Q&A (MERN-DockMind)

## 1. Project Introduction

DocuMind is a full-stack MERN application where you upload PDF files and ask questions about them. The AI answers **only from your documents**, shows **which document and page** each answer came from, and streams the reply word by word.

**Live demo:** https://dockmind-app.onrender.com
*(Free hosting: the first load can take about a minute while the server wakes up.)*

## 2. Problem Statement

Finding one fact inside long PDFs (resumes, reports, notes) means reading or searching manually. A normal chatbot can answer fluently but may make things up and cannot show where an answer came from.

DocuMind solves this with Retrieval-Augmented Generation (RAG): it finds the most relevant parts of **your** PDFs first, gives only those to the AI, and shows the sources. If your documents do not contain the answer, it says *"I don't know based on the provided documents"* instead of guessing.

## 3. Features

- Register and log in (JWT authentication)
- Upload PDF files (up to 10 MB each) and see their status (Processing, Ready)
- Ask questions and get answers streamed in real time
- Source references: document name, page and match percentage for every answer
- Saved conversations: create, rename, delete and reopen chats
- Follow-up questions understood using chat history
- Each user sees only their own documents and chats
- Rate limiting and input validation

## 4. Technology Stack

| Part | Tools |
|---|---|
| Frontend | React, Vite, React Router |
| Backend | Node.js, Express 5, Zod, Helmet, CORS, express-rate-limit |
| Database | MongoDB Atlas, Mongoose, Atlas Vector Search |
| AI answers | OpenRouter API (free models, such as Gemma) |
| AI embeddings | all-MiniLM-L6-v2 (runs locally on the server, 384 numbers per text) |
| PDF reading | unpdf, Multer (file upload) |
| Auth | JSON Web Tokens (JWT), bcrypt |
| Hosting | Render |

## 5. Architecture

```mermaid
flowchart LR
    A[React app<br/>browser] -->|REST + SSE| B[Express API<br/>Node.js]
    B --> C[(MongoDB Atlas<br/>users, documents,<br/>chunks, chats)]
    B --> D[Local embedding model<br/>all-MiniLM-L6-v2]
    B -->|prompt + context| E[OpenRouter<br/>LLM]
    E -->|streamed answer| B
```

- **Frontend:** React app that handles login, uploads and chat.
- **Backend:** Express API that checks the user, processes PDFs and builds answers.
- **Database:** MongoDB stores users, documents, text chunks with their vectors, and chats. Atlas Vector Search finds similar chunks.
- **AI provider:** OpenRouter writes the final answer from the chunks it is given.
- **Communication:** normal HTTPS requests for most actions, and Server-Sent Events (SSE) to stream the answer.

## 6. Project Structure

```
MERN-DockMind/
├── client/                 React frontend
│   └── src/
│       ├── api/            functions that call the backend
│       ├── auth/           login state and protected routes
│       ├── components/     chat panel, message bubbles, document list
│       ├── hooks/          useChat, useDocuments
│       └── pages/          Login, Signup, Home
├── server/                 Express backend
│   ├── scripts/            createVectorIndex.js (creates the Atlas vector index)
│   └── src/
│       ├── config/         env validation, database connection, constants
│       ├── controllers/    receive the request, send the response
│       ├── middleware/     auth, validation, rate limits, error handler
│       ├── models/         Mongoose schemas
│       ├── routes/         URL to controller mapping
│       ├── services/       the real work: PDF, chunking, embeddings, search, LLM
│       ├── validators/     Zod schemas for request data
│       └── utils/          helpers (HttpError, SSE)
├── docs/code0-activities/  Code0 activity reports
└── screenshots/            images used in this README
```

## 7. Application Workflow

**Registration and login**
1. The user submits name, email and password. Zod checks the input.
2. The password is hashed with bcrypt and the user is saved.
3. The server returns a JWT. The browser sends it with every later request.

**PDF upload and processing**
1. The PDF is uploaded and its text is extracted page by page (unpdf).
2. The text is cut into chunks of 900 characters with 150 characters of overlap.
3. Each chunk is turned into 384 numbers (an embedding) by the local model.
4. Chunks and vectors are saved in MongoDB, and the document is marked **Ready**.

**Asking a question**
1. The question is sent to the server as one normal request.
2. If it looks like a follow-up ("explain that more simply"), it is rewritten into a full question first.
3. The question is embedded with the same model and Atlas Vector Search finds the closest chunks, only from this user's documents.
4. Chunks below the relevance score are dropped. If none are left, the app answers "I don't know" without calling the AI.
5. The remaining chunks and the question go to the LLM, and the answer is streamed back token by token.
6. Sources are sent, and the question and answer are saved in the chat.

## 8. API Documentation

All routes except `/health`, register and login need the header `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Server and database status |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in and get a token |
| GET | `/api/auth/me` | Get the logged-in user |
| POST | `/api/documents` | Upload a PDF |
| GET | `/api/documents` | List my documents |
| DELETE | `/api/documents/:id` | Delete a document and its chunks |
| POST | `/api/search` | Search my chunks (without the AI) |
| POST | `/api/chat` | Ask a question, get the full answer |
| POST | `/api/chat/stream` | Ask a question, get the answer streamed (SSE) |
| GET | `/api/conversations` | List my chats |
| POST | `/api/conversations` | Create a chat |
| PATCH | `/api/conversations/:id` | Rename a chat |
| DELETE | `/api/conversations/:id` | Delete a chat and its messages |
| GET | `/api/conversations/:id/messages` | Get the messages of a chat |

## 9. Database Design

| Collection | Important fields |
|---|---|
| `users` | name, email (unique), passwordHash (hidden by default) |
| `pdfdocuments` | userId, fileName, status (processing / ready / failed), chunkCount |
| `chunks` | userId, documentId, documentName, chunkIndex, page, text, embedding (384 numbers, hidden by default) |
| `conversations` | userId, title, createdAt, updatedAt |
| `messages` | conversationId, role (user / assistant), content, sources |

Indexes: a unique index on user email, ordinary indexes for chat lookups, and an Atlas **vector index** named `chunk_vector_index` (cosine similarity, 384 dimensions, filtered by `userId`).

## 10. Screenshots

**Login**

![Login page](screenshots/login.png)

**Dashboard**

![Dashboard](screenshots/dashboard.png)

**PDF upload**

![PDF upload](screenshots/pdf-upload.png)

**Asking a question**

![AI chat](screenshots/ai-chat.png)

**Answer with sources**

![Answer with sources](screenshots/ai-response-sources.png)

## 11. Installation

**Prerequisites**
- Node.js 22 or newer
- A free MongoDB Atlas cluster
- A free OpenRouter API key

```bash
git clone https://github.com/pruthviraj82/MERN-DockMind.git
cd MERN-DockMind

cd server
npm install

cd ../client
npm install
```

**Server settings:** copy `server/.env.example` to `server/.env` and fill in:
`NODE_ENV`, `PORT`, `CLIENT_ORIGIN`, `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `LLM_API_KEY`, `LLM_MODELS`, `REWRITE_FOLLOWUPS`

**Client settings:** create `client/.env` with `VITE_API_URL=http://localhost:5000`

Never commit `.env` files.

## 12. Run Instructions

Create the vector index once (wait until it says it is queryable):

```bash
cd server
node --env-file=.env scripts/createVectorIndex.js
```

Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in a second terminal:

```bash
cd client
npm run dev
```

Open http://localhost:5173

## 13. Deployment

- **Live application:** https://dockmind-app.onrender.com
- **Hosting:** Render
- **Database:** MongoDB Atlas (free cluster with the vector index)
- **Settings:** all secrets are set as environment variables in the Render dashboard, not in the code.

The free plan sleeps when idle, so the first request after a pause can take 30 to 60 seconds.

## 14. Testing

**Automated tests** (`cd server && npm test`): health route, unknown route (404), register validation, protected routes without a token, and a register/login integration test.

> Result: *(run `npm test` and write the real result here, for example "13 passed")*

**Manual checks**

| Check | Result |
|---|---|
| Register and log in | Passed (local) |
| Upload a PDF and see it become Ready with chunks | Passed (local) |
| Ask a question and receive a streamed answer with sources | Passed (local) |
| Ask something not in the PDF and get "I don't know" | Passed (local) |
| Chats are saved and reopen after refresh | Passed (local) |
| Rate limit returns HTTP 429 after too many requests | *(to confirm)* |
| Same flow on the live Render site | *(to confirm)* |

## 15. Known Limitations

- Only text PDFs work. Scanned PDFs (images without text) are not read because there is no OCR.
- Answers use free OpenRouter models, which have daily and per-minute limits. Sometimes the app shows "AI service is busy".
- On the free Render plan the app sleeps when idle and has limited memory.
- Uploads are limited to 10 MB per PDF.
- The Code0 review found duplicate route registrations in the auth and chat routes. These are noted for clean-up.
- Some service errors are returned as HTTP 500 instead of a more specific status.

## 16. Code0 Experience

Code0 was used as an AI coding assistant inside VS Code. Each activity has a PDF report in `docs/code0-activities/`. I checked Code0's findings against the code myself.

| Activity | What was done | Outcome | Report |
|---|---|---|---|
| 1. Architecture and login flow | Asked Code0 to explain the repository and trace a login request from the React page to MongoDB and back | Clear map of client and server files and the full login path. No code changed. | [PDF](docs/code0-activities/activity-1/) |
| 2. Slow-login message | Asked Code0 to show "Server is waking up, please wait" when login takes more than 2.5 seconds | Changed only `LoginPage.jsx`. A review step caught a state-reset bug, which was fixed. The frontend build passed. | [PDF](docs/code0-activities/activity-2/) |
| 3. API error handling review | Reviewed the error handler, validation, auth, rate limiting and HttpError flow | Errors flow to one central handler. Found duplicate route registrations and some service errors returning 500. No code changed. | [PDF](docs/code0-activities/activity-3/activity-3-api-error-handling-review.pdf) |
| 4 and 5 | *(add after you complete them)* | | |

### Code0 review of the whole application

Code0 reviewed the full project and gave it an overall score of **7 out of 10**. It praised the clean layered structure (route, controller, service), the central error handler, the secure login handling, Zod input validation, per-user data isolation and the streaming design.

![Code0 review of the application](docs/code0-activities/code0-review.png)

### Manual testing of Activity 2
*(Write your real results here after testing: fast login, slow response, wrong password, successful login.)*