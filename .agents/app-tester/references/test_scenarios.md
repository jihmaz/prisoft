# Test Scenarios and Patterns

This reference document outlines common test scenarios and patterns for the application. Use these as blueprints when generating the test plan.

## 1. Backend Testing (Node.js/Express/TypeScript)

### API Endpoint Tests
- **Authentication**: Verify JWT issuance, token refresh, and protected route access.
- **Validation**: Test input validation using `zod` or equivalent.
- **Database Integrity**: Ensure CRUD operations correctly interact with SQLite/Drizzle.
- **AI Route Simulation**: Mocking external AI responses to test local logic.

### Integration Patterns
- **Database Mocking**: Using `better-sqlite3` in-memory for fast integration tests.
- **Middleware Chain**: Verifying auth, error handling, and request logging middleware.

## 2. Frontend Testing (Next.js/React)

### Component Tests
- **Unit Testing**: Testing individual UI components (buttons, inputs) with Vitest/Testing Library.
- **State Management**: Verifying `zustand` store updates and persistence.
- **Hooks**: Testing custom hooks like `useBlockData`.

### E2E Testing (Playwright)
- **User Flows**: Login -> Dashboard -> Project Creation -> Editing -> Publishing.
- **Responsive Design**: Testing layouts across mobile, tablet, and desktop viewports.
- **Network Interception**: Using Playwright to mock backend responses for frontend-only tests.

## 3. Full-Stack Integration

### Data Consistency
- **Schema Validation**: Ensuring frontend data structures match backend Drizzle schemas.
- **Real-time Updates**: If applicable, testing WebSocket or polling-based data sync.
