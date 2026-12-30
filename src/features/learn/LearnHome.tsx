import { solved } from '@/core/cube';
import { CubeCanvas } from '@/components/CubeCanvas';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { learnLayers, learnLessons, type LearnLesson } from '@/learn/data';
import type { LearnProgress } from '@/learn/progress';

const LAYER_COPY: Record<string, { title: string; blurb: string; pitch: number }> = {
  '1': { title: 'Tầng 1 trắng', blurb: 'Hoàn thành mặt trắng và hàng dưới của bốn mặt bên.', pitch: -0.55 },
  '2': { title: 'Tầng 2 hai tầng dưới', blurb: 'Giữ tầng trắng và đưa bốn cạnh giữa về đúng khe.', pitch: 0.42 },
  '3': { title: 'Tầng 3 hoàn thiện — bắt đầu bằng chữ thập vàng', blurb: 'Tạo chữ thập vàng rồi hoàn thiện toàn khối.', pitch: 0.48 },
};

type Props = {
  progress: LearnProgress;
  selectedLayerId: string | null;
  onSelectLayer: (layerId: string) => void;
  onOpenLesson: (lessonId: string) => void;
};

function layerLessons(layerId: string) {
  return learnLessons.filter(lesson => lesson.layerId === layerId);
}

function completedCount(progress: LearnProgress, lessons: LearnLesson[]) {
  return lessons.filter(lesson => progress.lessons[lesson.id]?.completed).length;
}

function resumeLesson(progress: LearnProgress, layerId: string) {
  const lessons = layerLessons(layerId);
  const current = lessons.find(lesson => lesson.id === progress.currentLessonId);
  if (current) return current;
  return lessons.find(lesson => !progress.lessons[lesson.id]?.completed) ?? lessons[0];
}

export function LearnHome({ progress, selectedLayerId, onSelectLayer, onOpenLesson }: Props) {
  const selected = learnLayers.find(layer => layer.id === selectedLayerId) ?? null;

  return (
    <section className="page learn-home" id="learn-home">
      <div className="eyebrow">HỌC RUBIK</div>
      <h1>
        Hiểu cách xoay.
        <br />
        <span>Giải theo từng tầng.</span>
      </h1>
      <p>Ba tầng học, bắt đầu từ mặt trắng. Có thể mở lại bất kỳ bài nào.</p>
      <div className="learn-layers">
        {learnLayers.map(layer => {
          const copy = LAYER_COPY[layer.id];
          const lessons = layerLessons(layer.id);
          const done = completedCount(progress, lessons);
          const resume = resumeLesson(progress, layer.id);
          const continuing = Boolean(progress.currentLessonId && lessons.some(lesson => lesson.id === progress.currentLessonId));
          return (
            <Card className="learn-layer-card" key={layer.id} data-layer={layer.id}>
              <div className="learn-layer-cube">
                <CubeCanvas className="learn-mini-cube" state={solved} pitch={copy.pitch} ariaLabel={`Mục tiêu ${copy.title}`} />
              </div>
              <div className="learn-layer-body">
                <h2>{copy.title}</h2>
                <p>{copy.blurb}</p>
                <p className="learn-progress" data-progress={`${done}/${lessons.length}`}>
                  Tiến độ {done} / {lessons.length} bài
                </p>
                <div className="learn-layer-actions">
                  <Button className="min-h-11" variant="outline" onClick={() => onSelectLayer(layer.id)}>
                    Xem bài
                  </Button>
                  <Button className="min-h-11" variant="primary" onClick={() => onOpenLesson(resume.id)}>
                    {continuing ? 'Tiếp tục' : 'Học'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
      {selected && (
        <section className="learn-lesson-list" aria-label={`Danh sách bài ${LAYER_COPY[selected.id].title}`}>
          <h2>{LAYER_COPY[selected.id].title}</h2>
          <div className="learn-lesson-items">
            {layerLessons(selected.id).map(lesson => (
              <Button
                key={lesson.id}
                variant="outline"
                className="learn-lesson-item min-h-11"
                data-lesson={lesson.id}
                onClick={() => onOpenLesson(lesson.id)}
              >
                <span>
                  Bài {lesson.id} · {lesson.title}
                </span>
                <small>{progress.lessons[lesson.id]?.completed ? 'Đã hoàn thành' : lesson.goal}</small>
              </Button>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
