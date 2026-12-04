// styles
import '../../styles.scss';
import './secondary.scss';

// html
import html from './secondary.html';

// dependencies
import '../../components/secondary/secondary_page/secondary_page';
import '../../components/common/footer/footer';

// initialize
import { initializePage } from '@core/scripts/page_init';
initializePage(html);
