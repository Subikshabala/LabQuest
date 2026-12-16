export const scenarios = [
  {
    _id: 'database-connection-failure',
    title: 'Database Connection Failure',
    description:
      'A web application suddenly cannot connect to its database. Identify the root cause and restore a reliable connection without interrupting healthy services.',
    difficulty: 'Intermediate',
    duration: '5 minutes',
    diagnosticActions: [
      {
        id: 'server-status',
        title: 'Check database server status',
        detail: 'Confirm the database service is accepting connections.',
        icon: 'server',
        result: 'PostgreSQL is active and accepting connections on port 5432.',
        feedback: 'The database server is healthy. The failure is likely elsewhere in the connection path.',
      },
      {
        id: 'credentials',
        title: 'Verify database credentials',
        detail: 'Test the application user and its configured password.',
        icon: 'key',
        result:
          'Authentication failed for user "app_reader". The configured secret expired 18 minutes ago.',
        feedback:
          'Root cause identified: the application is using an expired database credential.',
      },
      {
        id: 'network',
        title: 'Check network connectivity',
        detail: 'Test whether the application can reach the database host.',
        icon: 'network',
        result: 'TCP connection to db.internal:5432 succeeded. Latency: 4 ms.',
        feedback:
          'Network connectivity is working normally. No routing or firewall issue detected.',
      },
      {
        id: 'restart',
        title: 'Restart the database service',
        detail: 'Restart the service to attempt to restore availability.',
        icon: 'refresh',
        result:
          'Restart skipped: the service is already healthy. No changes were made.',
        feedback:
          'A restart is not indicated. Restarting a healthy service could disrupt active connections.',
      },
    ],
    initialLogs: [
      {
        time: '09:41:02.113',
        level: 'INFO',
        message: 'api-gateway: database connection pool initialized (max=20)',
      },
      {
        time: '09:41:08.407',
        level: 'WARN',
        message: 'orders-service: connection attempt failed; retrying in 2s',
      },
      {
        time: '09:41:10.522',
        level: 'ERROR',
        message: 'orders-service: could not establish database connection',
      },
      {
        time: '09:41:12.004',
        level: 'INFO',
        message: 'health-check: database dependency reported as degraded',
      },
    ],
  },
]

export function getScenarioById(id) {
  return scenarios.find((scenario) => scenario._id === id)
}
