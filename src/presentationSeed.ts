import { seedState } from "./seed.ts";
import { applyAction } from "./domain.ts";
import { addDays, today, sessionDates } from "./utils.ts";
/** Explicitly opt-in presentation dataset, never used for live setup. */
export function seedPresentationState() {
  let state = seedState();
  const templates = ["LOP-04", "LOP-05", "LOP-06", "LOP-07"];
  for (let i = 0; i < 4; i++) {
    const base = state.ops.courses.find((c) => c.id === templates[i])!;
    const dates = sessionDates(addDays(today(), 21), [2, 4], 16);
    const course = {
      ...base,
      teacherId: i === 0 ? "GV-1" : base.teacherId,
      id: `PDF-LOP-${i + 1}`,
      name: `${state.ops.subjects.find((s) => s.id === base.subjectId)!.name} ${base.grade} · Lớp mở rộng`,
      time: "15:30–17:00",
      days: [2, 4],
      start: dates[0],
      end: dates.at(-1)!,
      capacity: 20,
      status: "Đang mở" as const,
    };
    state.ops.courses.push(course);
    dates.forEach((date, j) =>
      state.ops.lessons.push({
        id: `PDF-BUOI-${i + 1}-${j + 1}`,
        courseId: course.id,
        date,
        teacherId: course.teacherId,
        substituteNote: "",
      }),
    );
  }
  const surnames = ["Nguyễn", "Trần", "Lê", "Phạm", "Võ", "Đặng"];
  const names = [
    "Bảo An",
    "Minh Khang",
    "Thảo Vy",
    "Gia Hân",
    "Nhật Minh",
    "Khánh Linh",
    "Đức Anh",
    "Tuệ Nhi",
    "Hoàng Nam",
    "Ngọc Mai",
  ];
  for (let i = 0; i < 60; i++) {
    const c = state.ops.courses.find((c) => c.id === `PDF-LOP-${(i % 4) + 1}`)!;
    state = applyAction(state, "QL-MINH", "student", {
      name: `${surnames[Math.floor(i / 10)]} ${names[i % 10]}`,
      birth: `${Number(today().slice(0, 4)) - c.grade - 6}-05-05`,
      grade: c.grade,
      school: "Trường minh họa",
      parent: `Phụ huynh mẫu ${i + 41}`,
      zalo: "090" + String(1000000 + i).padStart(7, "0"),
      courseId: c.id,
    }).state;
  }
  state.ops.students.forEach((s) => {
    s.contactChannel = "zalo";
    s.guardianConsent = {
      granted: true,
      guardian: s.parent,
      purpose: "Dữ liệu đồng ý giả lập chỉ phục vụ bài demo",
      recordedAt: new Date().toISOString(),
      recordedBy: "DEMO",
    };
  });
  state.ops.settings.reserveRate = 10;
  state.warehouse = null;
  return state;
}
