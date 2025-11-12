# EduMitra Frontend Setup

## Overview

Complete Next.js application with role-based authentication and management features for EduMitra education management system.

## Features Implemented

### Authentication & Authorization
- ✅ Login page (`/login`)
- ✅ Admin registration page (`/admin/register`)
- ✅ Role-based protected routes
- ✅ JWT token management with auto-logout on 401
- ✅ Zustand state management with persistence

### Admin Features
- ✅ **Dashboard** (`/admin/dashboard`) - Stats overview with quick actions
- ✅ **Students Management** (`/admin/students`) - CRUD operations with modal forms
- ✅ **Batches Management** (`/admin/batches`) - Create and manage class batches
- ✅ **Fees Management** (`/admin/fees`) - Track fees, mark paid, send reminders
- ✅ **Attendance** (`/admin/attendance`) - Mark student attendance by batch and date
- ✅ **Homework** (`/admin/homework`) - Create and assign homework with notifications

### Teacher Features
- ✅ **Dashboard** (`/teacher/dashboard`) - Overview of assigned batches and students
- ✅ Role-restricted access to only their batches and students
- ✅ Attendance marking capability
- ✅ Homework assignment capability

### UI Components
- ✅ **Table** - Reusable data table with sorting and actions
- ✅ **Modal** - Dialog component for forms
- ✅ **Toast** - Notification system for success/error messages
- ✅ **ProtectedRoute** - HOC for role-based route protection
- ✅ **DashboardLayout** - Responsive sidebar with role-based navigation

### Design & Responsiveness
- ✅ Clean, data-driven UI with single theme color (#137fec - primary)
- ✅ Fully responsive (mobile-first approach)
- ✅ Dark mode support
- ✅ Material Symbols icons
- ✅ Tailwind CSS v4
- ✅ Inter font for consistent typography

## Installation

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Environment Configuration

Create `.env.local` from the example:

```bash
cp env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
NODE_ENV=development
```

### 3. Run Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3001` (or next available port).

## Authentication Flow

### Admin Flow
1. Admin registers at `/admin/register` (first-time setup)
2. Admin logs in at `/login`
3. Redirected to `/admin/dashboard`
4. Can create teachers, students, batches, manage fees, attendance, and homework

### Teacher Flow
1. Admin creates teacher account (provides credentials)
2. Teacher logs in at `/login` with provided credentials
3. Redirected to `/teacher/dashboard`
4. Can only access assigned batches and students
5. Can mark attendance and create homework for their batches

## Project Structure

```
frontend/
├── app/
│   ├── admin/
│   │   ├── dashboard/page.tsx
│   │   ├── students/page.tsx
│   │   ├── batches/page.tsx
│   │   ├── fees/page.tsx
│   │   ├── attendance/page.tsx
│   │   ├── homework/page.tsx
│   │   └── register/page.tsx
│   ├── teacher/
│   │   └── dashboard/page.tsx
│   ├── login/page.tsx
│   ├── layout.tsx
│   └── page.tsx (redirects based on role)
├── components/
│   ├── ui/
│   │   ├── Table.tsx
│   │   ├── Modal.tsx
│   │   └── Toast.tsx
│   ├── AuthGuard.tsx
│   ├── ProtectedRoute.tsx
│   └── DashboardLayout.tsx
├── lib/
│   ├── api.ts (base API + auth)
│   ├── adminApi.ts (admin endpoints)
│   └── teacherApi.ts (teacher endpoints)
├── store/
│   └── authStore.ts (Zustand state)
└── env.example
```

## API Integration

### Base Configuration
- Axios instance with interceptors
- Automatic token injection in headers
- Auto-logout on 401 responses
- Centralized error handling

### Admin APIs
- Students: getAll, getById, create, update, delete
- Batches: getAll, getById, create, update, delete
- Fees: getAll, getPending, markPaid, sendReminder
- Attendance: getByBatchAndDate, submit
- Homework: getAll, create, getByBatch
- Teachers: create, getAll

### Teacher APIs
- Batches: getMyBatches
- Students: getMyStudents
- Attendance: getByBatchAndDate, submit
- Homework: getMyHomework, create

## Theme Configuration

### Colors
- Primary: `#137fec`
- Background Light: `#f6f7f8`
- Background Dark: `#101922`

### Typography
- Font: Inter
- Material Symbols icons for consistent iconography

## Security Features

- ✅ Protected routes with role-based access control
- ✅ JWT token stored in localStorage with auto-cleanup
- ✅ Automatic redirect on unauthorized access
- ✅ Role verification on both frontend and backend
- ✅ Client-side hydration handling for SSR

## Responsive Breakpoints

- Mobile: < 640px
- Tablet: 640px - 1024px
- Desktop: > 1024px

## Next Steps

1. **Backend Integration**: Ensure backend APIs match the expected endpoints
2. **Testing**: Add unit and integration tests
3. **Teacher Pages**: Complete teacher-specific pages for batches, students, attendance, and homework
4. **Advanced Features**: 
   - File uploads for homework
   - Bulk operations
   - Export functionality
   - Advanced analytics

## Common Commands

```bash
# Development
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Lint code
npm run lint
```

## Troubleshooting

### Port Already in Use
If port 3000 is taken by backend, Next.js will automatically use 3001 or next available port.

### API Connection Issues
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Ensure backend is running
- Verify CORS is configured on backend

### Authentication Issues
- Clear localStorage: `localStorage.clear()`
- Check JWT token validity
- Verify role matches expected values ('admin' or 'teacher')

## Support

For issues or questions, refer to the project documentation or contact the development team.

