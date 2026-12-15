// حالة مشتركة بين الـHTML والـCanvas (من غير re-render كل frame)
import type { FilmId } from "./copy";

export const stage = {
  film: "intro" as FilmId,
  progress: 0, // تقدّم الـscroll جوه الفيلم الحالي 0..1
  agent: 0, // الـagent المنوّر في فيلم سهم
  island: null as number | null, // القفز لجزيرة محددة في فيلم الرحلة
  cvFixed: false, // تزامن حالة مراجعة الـCV بين الـ2D والـ3D
  cvConf: 0.75, // عتبة الثقة في فيلم Computer Vision
  cvFast: true, // وضع الاستدلال المتوازي (-35% latency)
  burst: 0, // confetti
  ripple: 0, // موجة الصدمة عند الكليك
  rippleX: 0,
  rippleY: 0,
  mx: 0, // إحداثي الماوس المُطبّع (-0.5..0.5) لتفاعل النقط
  my: 0,
  mActive: false,
  rtl: false, // عكس مكان الـ3D في العربي
};
