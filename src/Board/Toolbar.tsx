import { useContext } from 'react';
import Avatar from '../Avatar';
import { DialogContext } from '../Dialogues';
import type { User } from '../Types';
import './Toolbar.css';
import { classes } from '../Utils';
import PersonIcon from '@material-design-icons/svg/filled/person.svg?react';
import LanguageIcon from '@material-design-icons/svg/filled/language.svg?react';
import SmartToyIcon from '@material-design-icons/svg/filled/smart_toy.svg?react';
import AutoAwesomeIcon from '@material-design-icons/svg/filled/auto_awesome.svg?react';
import { useTranslation } from 'react-i18next';

interface ToolbarProps {
  friend?: User;
  ai?: boolean;
}

export default function Toolbar({ friend, ai }: ToolbarProps) {
  const { state: dialogState, toggle } = useContext(DialogContext)!;
  const { t } = useTranslation();
  return (
    <div id="toolbar" onPointerUp={(e) => { toggle(); e.stopPropagation(); }} className={classes({ active: dialogState })}>
      {friend
        ? <Avatar user={friend} />
        : ai ? <span className="ai-icon">
            <SmartToyIcon className="material-icons-svg notranslate" />
            <AutoAwesomeIcon className="material-icons-svg notranslate" />
          </span>
        : <span className="offline-icon">
            <LanguageIcon className="material-icons-svg notranslate" />
            <PersonIcon className="material-icons-svg notranslate" />
          </span>}
      <h2>{friend?.name ?? t(ai ? 'aiOpponent' : 'local')}</h2>
    </div>
  );
} 
