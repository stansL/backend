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
import KittyConfig from './KittyConfig.js';
import NotificationSettings from './NotificationSettings.js';
import SystemSettings from './SystemSettings.js';
import MemberLoanStatus from './MemberLoanStatus.js';
import KittyLoan from './KittyLoan.js';
import LoanRepayment from './LoanRepayment.js';
import LoanHistory from './LoanHistory.js';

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

  // Loan Management associations
  // User <-> MemberLoanStatus (1:1)
  User.hasOne(MemberLoanStatus, { foreignKey: 'userId', as: 'loanStatus' });
  MemberLoanStatus.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  MemberLoanStatus.belongsTo(User, { foreignKey: 'updatedBy', as: 'updater' });

  // KittyConfig associations
  KittyConfig.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  KittyConfig.belongsTo(User, { foreignKey: 'updatedBy', as: 'updater' });

  // User <-> KittyLoan (1:Many)
  User.hasMany(KittyLoan, { foreignKey: 'userId', as: 'loans' });
  KittyLoan.belongsTo(User, { foreignKey: 'userId', as: 'borrower' });
  KittyLoan.belongsTo(User, { foreignKey: 'disbursedBy', as: 'disburser' });
  KittyLoan.belongsTo(User, { foreignKey: 'approvedBy', as: 'approver' });

  // KittyLoan <-> LoanRepayment (1:Many)
  KittyLoan.hasMany(LoanRepayment, { foreignKey: 'loanId', as: 'repayments' });
  LoanRepayment.belongsTo(KittyLoan, { foreignKey: 'loanId', as: 'loan' });
  LoanRepayment.belongsTo(User, { foreignKey: 'userId', as: 'payer' });
  LoanRepayment.belongsTo(User, { foreignKey: 'processedBy', as: 'processor' });

  // KittyLoan <-> LoanHistory (1:Many)
  KittyLoan.hasMany(LoanHistory, { foreignKey: 'loanId', as: 'history' });
  LoanHistory.belongsTo(KittyLoan, { foreignKey: 'loanId', as: 'loan' });
  LoanHistory.belongsTo(User, { foreignKey: 'performedBy', as: 'performer' });

  // NotificationSettings associations
  NotificationSettings.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  NotificationSettings.belongsTo(User, { foreignKey: 'updatedBy', as: 'updater' });
  
  // SystemSettings associations
  SystemSettings.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  SystemSettings.belongsTo(User, { foreignKey: 'updatedBy', as: 'updater' });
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
  KittyConfig,
  NotificationSettings,
  SystemSettings,
  MemberLoanStatus,
  KittyLoan,
  LoanRepayment,
  LoanHistory,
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
  KittyConfig,
  NotificationSettings,
  SystemSettings,
  MemberLoanStatus,
  KittyLoan,
  LoanRepayment,
  LoanHistory,
};
