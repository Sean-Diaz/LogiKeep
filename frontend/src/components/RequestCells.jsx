// Small table cells shared by the admin pages.
export function StudentCell({ student }) {
  return (
    <>
      <strong>{student?.full_name || student?.email || 'Unknown'}</strong>
      <small className="cell-sub">ID {student?.student_id || '-'}</small>
    </>
  );
}

export function CourseCell({ student }) {
  return <>{[student?.program, student?.year_section].filter(Boolean).join(' ') || '-'}</>;
}