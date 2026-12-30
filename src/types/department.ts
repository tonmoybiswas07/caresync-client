/**
 * Public department shapes mirrored from the CareSync API.
 * Source of truth: `server/src/modules/department/department.service.ts`
 * (`SafeDepartment`, `PaginatedDepartmentsResult`).
 *
 * Departments are the platform's admin-managed care catalog and the closest
 * public equivalent to "medical specialties" (`GET /api/v1/departments`).
 */
export interface Department {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  image: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

/** `data` payload of `GET /api/v1/departments`. */
export interface DepartmentListResponse {
  departments: Department[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
