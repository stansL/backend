import sequelize from '../config/database.js';
import User from './User.js';
import DashboardStat from './DashboardStat.js';
import SupportTicket from './SupportTicket.js';
import TodoTask from './TodoTask.js';
import TimelineEvent from './TimelineEvent.js';
import ChartData from './ChartData.js';
import Beneficiary from './Beneficiary.js';
import PaymentMode from './PaymentMode.js';
import TransactionType from './TransactionType.js';
import MemberTransaction from './MemberTransaction.js';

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

  // MemberTransaction associations
  User.hasMany(MemberTransaction, { foreignKey: 'userId', as: 'transactions' });
  MemberTransaction.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  MemberTransaction.belongsTo(User, { foreignKey: 'processedBy', as: 'processor' });
  
  TransactionType.hasMany(MemberTransaction, { foreignKey: 'transactionTypeId', as: 'transactions' });
  MemberTransaction.belongsTo(TransactionType, { foreignKey: 'transactionTypeId', as: 'transactionType' });
  
  PaymentMode.hasMany(MemberTransaction, { foreignKey: 'paymentModeId', as: 'transactions' });
  MemberTransaction.belongsTo(PaymentMode, { foreignKey: 'paymentModeId', as: 'paymentMode' });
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
  PaymentMode,
  TransactionType,
  MemberTransaction,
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
  PaymentMode,
  TransactionType,
  MemberTransaction,
};
