/**
 * Canonical Juskoe wordmark: "juskoe." in Lexend 700, one weight, the same as the big footer word and the app
 * title bar. Kept in one place so the navbar and every auth/account page render it identically.
 */
const Wordmark = ({ size = 20, color = "#121214" }: { size?: number; color?: string }) => (
  <span
    style={{
      lineHeight: 1,
      fontSize: size,
      userSelect: "none",
      fontFamily: "'Lexend Variable','Lexend','Switzer',sans-serif",
      fontWeight: 700,
      letterSpacing: "-0.045em",
      color,
    }}
  >
    juskoe.
  </span>
);
export default Wordmark;
