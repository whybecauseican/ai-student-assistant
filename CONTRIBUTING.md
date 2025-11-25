# 🤝 Contributing to AI Student Assistant

Thank you for your interest in contributing to the AI Student Assistant project! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Testing Guidelines](#testing-guidelines)

## Code of Conduct

### Our Standards

- Be respectful and inclusive
- Welcome newcomers and help them learn
- Focus on constructive feedback
- Respect different viewpoints and experiences

### Our Responsibilities

- Maintain a welcoming environment
- Address conflicts constructively
- Follow community guidelines

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or cloud)
- Git
- Basic knowledge of React and Node.js

### Setting Up Development Environment

1. **Fork the repository**
   ```bash
   # Fork on GitHub, then clone your fork
   git clone https://github.com/yourusername/ChatbotProject.git
   cd ChatbotProject
   ```

2. **Add upstream remote**
   ```bash
   git remote add upstream https://github.com/originalowner/ChatbotProject.git
   ```

3. **Install dependencies**
   ```bash
   # Backend
   cd server
   npm install
   
   # Frontend
   cd ../chatbot
   npm install
   ```

4. **Set up environment variables**
   ```bash
   # Copy example files
   cp server/.env.example server/.env
   cp chatbot/.env.example chatbot/.env
   
   # Edit with your configuration
   ```

5. **Start development servers**
   ```bash
   # Terminal 1: Backend
   cd server
   npm start
   
   # Terminal 2: Frontend
   cd chatbot
   npm run dev
   ```

## Development Workflow

### Branch Naming Convention

- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring
- `test/` - Test additions/updates
- `chore/` - Maintenance tasks

**Examples:**
- `feature/add-dark-mode`
- `fix/authentication-bug`
- `docs/update-readme`

### Workflow Steps

1. **Create a branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Write clean, readable code
   - Follow coding standards
   - Add tests if applicable
   - Update documentation

3. **Test your changes**
   ```bash
   # Backend tests
   cd server
   npm test
   
   # Frontend linting
   cd ../chatbot
   npm run lint
   ```

4. **Commit your changes**
   ```bash
   git add .
   git commit -m "feat: add new feature description"
   ```

5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request**
   - Go to GitHub
   - Click "New Pull Request"
   - Select your branch
   - Fill out the PR template

## Coding Standards

### JavaScript/TypeScript

- Use **ES6+** features
- Follow **ESLint** configuration
- Use **meaningful variable names**
- Add **comments** for complex logic
- Keep functions **small and focused**

**Example:**
```javascript
// Good
async function fetchStudentData(idNumber) {
  try {
    const response = await callExternalAPI(idNumber);
    return normalizeStudentData(response);
  } catch (error) {
    console.error('Failed to fetch student data:', error);
    throw error;
  }
}

// Bad
async function get(id) {
  const r = await api(id);
  return r;
}
```

### React Components

- Use **functional components** with hooks
- Keep components **small and reusable**
- Use **propTypes** or TypeScript
- Extract **custom hooks** for reusable logic

**Example:**
```javascript
// Good
function StudentCard({ student, onSelect }) {
  return (
    <div className="student-card" onClick={() => onSelect(student)}>
      <h3>{student.name}</h3>
      <p>{student.program}</p>
    </div>
  );
}

// Bad
function Component(props) {
  return <div>{props.data.name}</div>;
}
```

### File Organization

- **One component per file**
- **Consistent naming**: PascalCase for components, camelCase for utilities
- **Group related files** in folders
- **Index files** for clean imports

### Code Comments

- **Explain why**, not what
- **Document complex algorithms**
- **Add JSDoc** for functions
- **Remove commented-out code**

**Example:**
```javascript
/**
 * Calculates GPA from grade entries
 * @param {Array<GradeEntry>} grades - Array of grade entries
 * @returns {number} Calculated GPA
 */
function calculateGPA(grades) {
  // Sum of (grade * units) / total units
  const totalPoints = grades.reduce((sum, grade) => 
    sum + (grade.value * grade.units), 0
  );
  const totalUnits = grades.reduce((sum, grade) => 
    sum + grade.units, 0
  );
  return totalPoints / totalUnits;
}
```

## Commit Guidelines

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting)
- `refactor`: Code refactoring
- `test`: Test additions/changes
- `chore`: Maintenance tasks

### Examples

```bash
feat(chat): add streaming response support

Add Server-Sent Events (SSE) for real-time chat responses.
Improves user experience with instant feedback.

Closes #123

---

fix(auth): resolve JWT token expiration issue

The token was expiring too quickly. Extended expiration time
to 24 hours and added refresh token mechanism.

Fixes #456

---

docs(readme): update installation instructions

Added MongoDB Atlas setup guide and environment variable
examples for better onboarding experience.
```

## Pull Request Process

### Before Submitting

- [ ] Code follows style guidelines
- [ ] Tests pass locally
- [ ] Documentation updated
- [ ] No console.logs or debug code
- [ ] Environment variables documented

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How to test the changes

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings generated
```

### Review Process

1. **Automated Checks**: CI/CD runs tests
2. **Code Review**: Maintainers review code
3. **Feedback**: Address review comments
4. **Approval**: Once approved, PR is merged

## Testing Guidelines

### Writing Tests

- **Test critical paths** first
- **Test edge cases**
- **Use descriptive test names**
- **Keep tests independent**

**Example:**
```javascript
describe('Student Data Normalization', () => {
  it('should normalize curriculum data correctly', () => {
    const rawData = [
      { course_code: 'CS101', course_title: 'Intro CS' }
    ];
    const normalized = normalizeCurriculum(rawData);
    expect(normalized[0]).toHaveProperty('courseCode');
    expect(normalized[0]).toHaveProperty('courseTitle');
  });

  it('should handle empty data arrays', () => {
    const normalized = normalizeCurriculum([]);
    expect(normalized).toEqual([]);
  });
});
```

### Running Tests

```bash
# Backend tests
cd server
npm test

# Frontend tests (if configured)
cd chatbot
npm test
```

## Documentation

### When to Update Documentation

- Adding new features
- Changing API endpoints
- Modifying architecture
- Adding configuration options

### Documentation Types

1. **README.md**: Project overview
2. **ARCHITECTURE.md**: Technical details
3. **EXAMPLES.md**: Usage examples
4. **Code Comments**: Inline documentation

## Questions?

- Open an issue for questions
- Check existing issues first
- Be specific about your question
- Provide context and examples

## Recognition

Contributors will be:
- Listed in CONTRIBUTORS.md
- Credited in release notes
- Acknowledged in the project

---

Thank you for contributing to the AI Student Assistant project! 🎉

