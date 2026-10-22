import layoutStyles from './layout';
import modalStyles from './modal';
import actionStyles from './actions';
import buttonStyles from './buttons';
import iconStyles from './icons';
import miscStyles from './misc';

export {CardBorderStyle, ProfileImageStyle, CardSurfaceStyle} from './exportedShapes';

const SharedStyles = {
  ...layoutStyles,
  ...modalStyles,
  ...actionStyles,
  ...buttonStyles,
  ...iconStyles,
  ...miscStyles,
};

export default SharedStyles;
