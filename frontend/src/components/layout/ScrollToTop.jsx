import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Jump the window back to the top whenever the route changes, so each page
// opens from its start instead of wherever the last one was scrolled to.
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

export default ScrollToTop;
