// styles
import '../../styles.scss';
import './home.scss';

// html
import html from './home.html';

// dependencies
import '../../components/common/header/header';
import '../../components/common/footer/footer';

// initialize
import { initializePage } from '@core/scripts/page_init';
import { initializeDesign } from '../../designs/initialize_design';
initializePage(html);
initializeDesign();
