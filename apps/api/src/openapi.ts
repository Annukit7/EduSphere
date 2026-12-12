export const openapi = {
  openapi: '3.0.3',
  info: { title: 'EduSphere API', version: '1.0.0', description: 'REST API for the EduSphere learning platform' },
  servers: [{ url: 'http://localhost:4000/api' }],
  paths: {
    '/health': { get: { summary: 'API health', responses: { '200': { description: 'Healthy' } } } },
    '/auth/signup': { post: { summary: 'Create learner account', responses: { '201': { description: 'Created' }, '400': { description: 'Invalid input' } } } },
    '/auth/signin': { post: { summary: 'Sign in', responses: { '200': { description: 'Session token' }, '401': { description: 'Invalid credentials' } } } },
    '/courses': { get: { summary: 'List courses', responses: { '200': { description: 'Course list' } } }, post: { summary: 'Create course (instructor/author/admin)', responses: { '201': { description: 'Created' }, '403': { description: 'Forbidden' } } } },
    '/my/enrollments': { get: { summary: 'List current learner enrollments', responses: { '200': { description: 'Enrollment list' } } } },
    '/certificates': { get: { summary: 'List current learner certificates', responses: { '200': { description: 'Certificate list' } } } }
  }
};
