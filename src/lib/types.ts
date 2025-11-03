export type UserProfile = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'Admin' | 'HR' | 'Team Leader' | 'Employee' | 'IT Support';
};

export type Employee = {
  id: string;
  name: string;
  email: string;
  avatar: string;
  department: string;
  role: 'Admin' | 'HR' | 'Team Leader' | 'Employee' | 'IT Support';
  status: 'Active' | 'Inactive';
  joiningDate: string;
  cnic?: string;
  contact?: string;
  hourlyRate?: number;
};

export type Attendance = {
  id: string;
  employeeId: string;
  employeeName: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  status: 'Present' | 'Absent' | 'On Leave';
};

export type Performance = {
  employeeId: string;
  date: string;
  rating: number; // 1-5
  notes: string;
};

export type Content = {
  id: string;
  title: string;
  type: 'PDF' | 'Image' | 'Video';
  category: 'Training' | 'Policy' | 'Notice' | 'FAQ';
  url: string;
  uploadDate: string;
  version?: number;
};

export type Leave = {
  id: string;
  employeeId: string;
  leaveType: 'Annual' | 'Sick' | 'Maternity' | 'Unpaid';
  startDate: string;
  endDate: string;
  status: 'Pending' | 'Approved' | 'Rejected';
};

export type Salary = {
  id: string;
  employeeId: string;
  date: string;
  basePay?: number;
  bonuses?: number;
  deductions?: number;
};

export type Budget = {
    id: string;
    departmentName: string;
    allocatedAmount: number;
    year: number;
    month: number;
};

export type Expense = {
    id: string;
    title: string;
    amount: number;
    category: "Utilities" | "Rent" | "Software" | "Marketing" | "Travel" | "Salary" | "Other";
    date: string;
    addedBy: string;
    addedByName: string;
};

export type Income = {
    id: string;
    title: string;
    amount: number;
    category: "Project" | "Sales" | "Services" | "Other";
    currency: "USD" | "PKR";
    date: string;
    addedBy: string;
    addedByName: string;
};


    
