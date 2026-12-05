import { RoleBoard } from '@/components/marketing/company/role-board';

export default function Demo() {
  return (
    <RoleBoard
      heading="Open roles"
      lead="Pick a team or a place to see what fits you."
      teamLabel="Team"
      placeLabel="Place"
      allLabel="All"
      countLabel="Open roles: {n}"
      freshLabel="New"
      applyLabel="View role"
      emptyText="No role matches these filters"
      resetLabel="Clear filters"
    />
  );
}
