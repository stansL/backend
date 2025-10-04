import sequelize from '../config/database.js';
import User from './User.js';
import DashboardStat from './DashboardStat.js';
import SupportTicket from './SupportTicket.js';
import TodoTask from './TodoTask.js';
import TimelineEvent from './TimelineEvent.js';
import ChartData from './ChartData.js';
import Beneficiary from './Beneficiary.js';

// Initialize associations
const initializeAssociations = () => {
  // User associations
  User.hasMany(SupportTicket, { foreignKey: 'userId', as: 'tickets' });
  User.hasMany(SupportTicket, { foreignKey: 'assignedTo', as: 'assignedTickets' });
  User.hasMany(TodoTask, { foreignKey: 'userId', as: 'todos' });
  User.hasMany(TimelineEvent, { foreignKey: 'userId', as: 'timelineEvents' });

  // SupportTicket associations
  SupportTicket.belongsTo(User, { foreignKey: 'userId', as: 'creator' });
  SupportTicket.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee' });

  // TodoTask associations
  TodoTask.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  // TimelineEvent associations
  TimelineEvent.belongsTo(User, { foreignKey: 'userId', as: 'user' });

  // Beneficiary associations
  User.hasMany(Beneficiary, { foreignKey: 'userId', as: 'beneficiaries' });
  Beneficiary.belongsTo(User, { foreignKey: 'userId', as: 'user' });
};

// Initialize associations
initializeAssociations();

const db = {
  sequelize,
  User,
  DashboardStat,
  SupportTicket,
  TodoTask,
  TimelineEvent,
  ChartData,
  Beneficiary,
};

export default db;
export {
  sequelize,
  User,
  DashboardStat,
  SupportTicket,
  TodoTask,
  TimelineEvent,
  ChartData,
  Beneficiary,
};
