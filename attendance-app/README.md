# 🎓 EduAttend — AI-Powered Attendance Management System

A full-stack college attendance management system built with React, Node.js, Express, and MongoDB.

---

## 📁 Project Structure

```
attendance-app/
├── backend/
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── models/
│   │   ├── User.js              # Student & Staff model
│   │   ├── Subject.js           # Subject model
│   │   └── Attendance.js        # Attendance model with static methods
│   ├── routes/
│   │   ├── auth.js              # Login, register, profile routes
│   │   ├── staff.js             # Staff dashboard, students list
│   │   ├── student.js           # Student dashboard, subject detail
│   │   ├── attendance.js        # Mark, edit, summary, CSV upload
│   │   └── subjects.js          # CRUD subjects, enroll students
│   ├── utils/
│   │   └── seed.js              # Database seeder with test data
│   ├── .env                     # Environment variables
│   ├── server.js                # Express entry point
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   └── Layout.jsx       # Sidebar + navbar layout
    │   ├── context/
    │   │   └── AuthContext.jsx  # Global auth state
    │   ├── pages/
    │   │   ├── Login.jsx        # Login with role selector
    │   │   ├── Register.jsx     # Registration form
    │   │   ├── StaffDashboard.jsx     # Staff home
    │   │   ├── ManageSubjects.jsx     # Create/enroll subjects
    │   │   ├── MarkAttendance.jsx     # Mark daily attendance
    │   │   ├── AttendanceSummary.jsx  # Subject-level analytics
    │   │   ├── StudentDashboard.jsx   # Student home
    │   │   └── StudentView.jsx        # Subject detail for student
    │   ├── utils/
    │   │   └── api.js           # Axios instance with interceptors
    │   ├── App.jsx              # Router + protected routes
    │   ├── main.jsx
    │   └── index.css            # Tailwind + custom styles
    ├── index.html
    ├── vite.config.js           # Dev server with proxy to backend
    ├── tailwind.config.js
    └── package.json
```

---

## ⚙️ Prerequisites

- **Node.js** v18+ (https://nodejs.org)
- **MongoDB** (Local install or MongoDB Atlas cloud)
- **npm** v9+

---

## 🚀 Installation & Setup

### Step 1 — Clone / open the project

```bash
# If downloaded as ZIP, extract it then:
cd attendance-app
```

### Step 2 — Setup Backend

```bash
cd backend

# Install dependencies
npm install

# Configure environment variables
# Open .env and update MONGODB_URI if needed:
# MONGODB_URI=mongodb://localhost:27017/attendance_db
# JWT_SECRET=your_super_secret_key_here

# Seed the database with test data
npm run seed

# Start the backend server (development mode)
npm run dev
```

Backend runs at: **http://localhost:5000**

### Step 3 — Setup Frontend (new terminal)

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

Frontend runs at: **http://localhost:5173**

---

## 🔑 Test Login Credentials

| Role    | Email                   | Password    |
|---------|-------------------------|-------------|
| Staff   | staff@college.edu       | staff123    |
| Student | student@college.edu     | student123  |

> Additional students are seeded with email format `name@student.edu` and password `student123`

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint              | Description         |
|--------|-----------------------|---------------------|
| POST   | /api/auth/login       | Login               |
| POST   | /api/auth/register    | Register            |
| GET    | /api/auth/me          | Get profile         |
| PUT    | /api/auth/profile     | Update profile      |

### Staff
| Method | Endpoint                        | Description              |
|--------|---------------------------------|--------------------------|
| GET    | /api/staff/dashboard            | Dashboard stats          |
| GET    | /api/staff/students             | List all students        |
| POST   | /api/staff/create-student       | Create student account   |
| GET    | /api/staff/analytics/:subjectId | Subject analytics        |

### Subjects
| Method | Endpoint                          | Description            |
|--------|-----------------------------------|------------------------|
| GET    | /api/subjects                     | Get subjects           |
| POST   | /api/subjects                     | Create subject         |
| PUT    | /api/subjects/:id                 | Update subject         |
| DELETE | /api/subjects/:id                 | Delete subject         |
| POST   | /api/subjects/:id/enroll          | Enroll students        |

### Attendance
| Method | Endpoint                           | Description             |
|--------|------------------------------------|-------------------------|
| POST   | /api/attendance/mark               | Mark bulk attendance    |
| GET    | /api/attendance/subject/:id        | Get records for subject |
| PUT    | /api/attendance/:id                | Edit single record      |
| GET    | /api/attendance/summary/:subjectId | Student summary         |
| GET    | /api/attendance/dates/:subjectId   | Get by date             |
| POST   | /api/attendance/upload-csv/:id     | Upload CSV              |

### Student
| Method | Endpoint                      | Description                |
|--------|-------------------------------|----------------------------|
| GET    | /api/student/dashboard        | Full attendance dashboard  |
| GET    | /api/student/subject/:id      | Subject detail             |

---

## 📊 Features

### Staff Portal
- ✅ Create and manage subjects
- ✅ Enroll/remove students from subjects
- ✅ Mark daily attendance with one-click checkboxes
- ✅ Edit existing attendance records
- ✅ View analytics with trend charts
- ✅ Export attendance report as CSV
- ✅ Dashboard with low-attendance alerts
- ✅ CSV upload for bulk attendance import

### Student Portal
- ✅ View subject-wise attendance percentage
- ✅ Color-coded status (Green/Yellow/Red)
- ✅ Monthly attendance bar chart
- ✅ Complete attendance history
- ✅ AI-powered attendance advisor
- ✅ Early warning system for low attendance

### AI Features (Rule-Based)
```
Attendance % = (Present / Total) × 100

Classes needed formula:
x = ⌈(0.75 × Total - Present) / 0.25⌉

Status thresholds:
  ≥ 75% → 🟢 Good  
  65–75% → 🟡 Warning  
  < 65%  → 🔴 Critical
```

---

## 🗄️ Database Models

```javascript
// User (Student & Staff)
{ name, email, password, role, registerNumber, department, year, section, staffId, subjects, isActive }

// Subject
{ subjectName, subjectCode, staffId, department, year, semester, credits, enrolledStudents, totalClasses }

// Attendance
{ subjectId, studentId, date, status (Present/Absent/Late), markedBy, remarks, session }
// Unique index on: subjectId + studentId + date (prevents duplicates)
```

---

## 🧪 Sample CSV for Bulk Upload

```csv
registerNumber,date,status
CS2021001,2024-01-15,Present
CS2021002,2024-01-15,Absent
CS2021003,2024-01-15,Present
```

Upload at: Staff → Mark Attendance → Upload CSV

---

## 🛠️ Tech Stack

| Layer       | Technology              |
|-------------|-------------------------|
| Frontend    | React 18 + Vite         |
| Styling     | Tailwind CSS            |
| Charts      | Recharts                |
| HTTP Client | Axios                   |
| Backend     | Node.js + Express       |
| Database    | MongoDB + Mongoose      |
| Auth        | JWT (jsonwebtoken)      |
| Password    | bcryptjs (12 rounds)    |
| Fonts       | Outfit + DM Sans (Google Fonts) |

---

## 🏗️ Production Build

```bash
# Build frontend
cd frontend
npm run build

# Serve frontend from backend (add to server.js):
# app.use(express.static(path.join(__dirname, '../frontend/dist')));
# app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../frontend/dist/index.html')));

# Set NODE_ENV=production in .env
# Use PM2 or similar for process management:
npm install -g pm2
pm2 start server.js --name "attendance-api"
```

---

## 🔒 Security Features

- Passwords hashed with bcrypt (12 salt rounds)
- JWT tokens with 7-day expiry
- Role-based access control (RBAC)
- Compound unique index on attendance (prevents duplicate marking)
- Input validation on all routes
- CORS configured for frontend origin only

---

## 📱 Responsive Design

The application is fully responsive and works on:
- 🖥️ Desktop (sidebar always visible)
- 📱 Mobile (collapsible hamburger menu)
- 📟 Tablet (adaptive grid layouts)
