# LabQuest – Interactive Diagnostic Learning Platform

## 1. Project Overview

**LabQuest** is an interactive diagnostic learning application that helps users develop problem-solving and troubleshooting skills through practical technical scenarios.

Instead of simply presenting questions and answers, the application allows users to investigate a scenario, perform diagnostic actions, identify the root cause, and receive an evaluated result.

The backend evaluates user submissions and tracks learning progress, while MongoDB stores scenario and attempt information.

## 2. Problem Statement

Traditional learning methods often focus on theoretical knowledge and predefined questions. However, practical problem-solving requires users to investigate situations, analyze available information, identify possible causes, and make decisions.

LabQuest addresses this by providing an interactive environment where users can practice diagnosing technical problems and receive feedback on their decisions.

## 3. Key Features

- **Interactive Scenarios:** Explore practical technical troubleshooting scenarios.
- **Diagnostic Actions:** Perform investigation steps to understand the problem.
- **Root Cause Identification:** Select the most appropriate diagnosis for each scenario.
- **Server-Side Evaluation:** Evaluate submitted answers through backend logic.
- **Progress Tracking:** Store and retrieve previous attempts.
- **Input Validation:** Validate API requests and handle invalid inputs.
- **Error Handling:** Provide appropriate responses when API requests or database operations fail.
- **Database Integration:** Store scenarios and evaluated attempts using MongoDB.

## 4. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| UI / Visualization | Recharts, Lucide React |
| Routing | React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| API Communication | Fetch API |
| Testing | Node.js Test Runner |
| Development Tools | VS Code, Code0 Extension, Git, GitHub |

## 5. Application Architecture

LabQuest follows a client-server architecture.

```text
                 USER
                   |
                   v
          REACT FRONTEND
             (Vite)
                   |
                   | HTTP Requests
                   v
          EXPRESS REST API
                   |
          -------------------
          |        |        |
          v        v        v
       Scenario Evaluation Progress
        API       API       API
          |        |        |
          -------------------
                   |
                   v
             MONGOOSE ODM
                   |
                   v
             MONGODB ATLAS
              /          \
             v            v
         Scenarios     Attempts
```

### Frontend

The React application provides the user interface for browsing scenarios, performing diagnostic activities, submitting answers, and viewing progress.

### Backend

The Express application exposes REST APIs, validates requests, evaluates submitted diagnoses, and manages scenario and progress operations.

### Database

MongoDB stores scenario information and user attempt records. Mongoose provides schema definitions and database operations.

## 6. Project Structure

```text
LabQuest/
│
├── client/
│   ├── src/
│   │   ├── data/
│   │   │   └── api.js
│   │   └── ...
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── data/
│   │   │   ├── evaluation.js
│   │   │   └── scenarios.js
│   │   ├── models/
│   │   │   ├── Attempt.js
│   │   │   └── Scenario.js
│   │   ├── app.js
│   │   ├── database.js
│   │   └── server.js
│   ├── test/
│   │   ├── api.test.js
│   │   ├── atlas.integration.test.js
│   │   └── frontend-api.test.js
│   └── package.json
│
├── .gitignore
└── README.md
```

## 7. API Endpoints

The backend provides the following REST API endpoints:

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks backend and database status |
| GET | `/api/scenarios` | Retrieves available scenarios |
| GET | `/api/scenarios/:id` | Retrieves a specific scenario |
| POST | `/api/evaluate` | Evaluates a submitted diagnosis |
| GET | `/api/progress` | Retrieves stored progress |
| POST | `/api/progress` | Stores a progress attempt |

### Example API Workflow

1. The frontend requests available scenarios.
2. The backend retrieves scenario information.
3. The user investigates a scenario and selects a diagnosis.
4. The frontend submits the response to the evaluation endpoint.
5. The backend evaluates the submission.
6. The attempt is stored in MongoDB when the database is available.
7. The frontend displays the evaluation result and progress information.

## 8. Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or a MongoDB instance
- Git

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd LabQuest
```

### Step 2: Install Backend Dependencies

```bash
cd server
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the `server` directory.

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Replace the MongoDB URI with your own connection string.

**Important:** Never upload your actual `.env` file or database credentials to GitHub.

### Step 4: Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

## 9. Running the Application

### Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

### Start the Frontend

From the `client` directory:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

The Vite development server proxies `/api` requests to the backend running on port 5000.

## 10. Testing

The backend uses Node.js's built-in test runner.

### Run Backend Tests

From the project root:

```bash
npm --prefix server test
```

### Run MongoDB Atlas Integration Test

In PowerShell:

```powershell
$env:LABQUEST_RUN_ATLAS_INTEGRATION = "1"
npm --prefix server test
Remove-Item Env:LABQUEST_RUN_ATLAS_INTEGRATION
```

The Atlas integration test verifies database connectivity, scenario availability, attempt storage, and progress retrieval.

### Build the Frontend

```bash
npm --prefix client run build
```

### Run Frontend Linting

```bash
npm --prefix client run lint
```

## 11. AI-Assisted Development – Code0

The Code0 VS Code Extension was used as an AI-assisted development tool during the implementation of LabQuest.

The following section documents specific development activities, how Code0 assisted, and how the generated or suggested changes were independently verified.

> Replace the examples below with the actual tasks you performed using Code0. Include only activities you genuinely completed.

| Development Activity | How Code0 Assisted | Independent Verification |
|---|---|---|
| [Actual task 1] | [Describe the assistance provided] | [Explain how you checked the result] |
| [Actual task 2] | [Describe the assistance provided] | [Explain how you checked the result] |
| [Actual task 3] | [Describe the assistance provided] | [Explain how you checked the result] |

### Independent Verification

AI-assisted code was reviewed and tested rather than accepted without verification.

Verification included:

- Reviewing the generated code and understanding its implementation.
- Running backend API tests.
- Checking frontend and backend communication.
- Verifying MongoDB Atlas connectivity and persistence.
- Testing application workflows and handling errors.

## 12. Error Handling and Known Limitations

- API requests are validated before processing.
- Backend errors are handled with appropriate HTTP responses.
- Database-dependent operations handle database unavailability.
- The evaluation endpoint can return a local evaluation result when database persistence is unavailable, with a warning.
- Progress retrieval requires database availability.
- The application is currently intended as a local development project unless separately deployed.

## 13. Future Enhancements

- User authentication and individual learning profiles.
- Additional technical diagnostic scenarios.
- Difficulty levels and structured learning paths.
- Detailed performance analytics.
- More interactive investigation workflows.