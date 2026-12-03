import { formatKst } from '../view';

export function Footer({ lastRun }: { lastRun: string | null }) {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div>
          <span className="footer-logo">장학모아</span> · 매일 오전 7시, 오후 7시 자동 업데이트
          <div className="footer-last">
            {lastRun ? `마지막 업데이트 ${formatKst(lastRun)}` : '마지막 업데이트 기록 없음 (수집이 아직 성공하지 않았어요)'}
          </div>
        </div>
        <div>출처: 공공데이터포털 · 청주대학교 · 청주시 · 충청북도 · 광양시 · 전라남도</div>
      </div>
    </footer>
  );
}
