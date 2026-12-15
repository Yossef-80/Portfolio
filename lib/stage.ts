// حالة مشتركة بين الـHTML والـCanvas (من غير re-render كل frame)
import type { FilmId } from "./copy";

export const stage = {
  film: "intro" as FilmId,
  progress: 0, // تقدّم الـscroll جوه الفيلم الحالي 0..1
  agent: 0, // الـagent المنوّر في فيلم سهم
  burst: 0, // confetti
};
