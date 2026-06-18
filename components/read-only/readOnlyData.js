import { FiBriefcase, FiUsers } from "react-icons/fi";

export const READ_ONLY_NAV_ITEMS = [
  {
    label: "Pipeline Accounts",
    icon: FiBriefcase,
    href: "/viewer/customers?view=pipeline",
  },
  {
    label: "Active Customers",
    icon: FiUsers,
    href: "/viewer/customers?view=active",
  },
];
