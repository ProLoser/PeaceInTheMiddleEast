// TODO: Cleanup this file 
// https://github.com/firebase/firebaseui-web-react/pull/173#issuecomment-1151532176
import { useEffect, useRef, useState, useCallback, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { onAuthStateChanged } from 'firebase/auth';
import 'firebaseui/dist/firebaseui.css';
import * as firebaseui from 'firebaseui';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import ToggleFullscreen from './ToggleFullscreen';
import './Login.css';
import { DialogContext } from '.';
import { User } from '../Types';
import Version from './Version';
import MenuIcon from '@material-design-icons/svg/filled/menu.svg?react';
import RestartAltIcon from '@material-design-icons/svg/filled/restart_alt.svg?react';
import BugReportIcon from '@material-design-icons/svg/filled/bug_report.svg?react';
import InfoIcon from '@material-design-icons/svg/filled/info.svg?react';
import PolicyIcon from '@material-design-icons/svg/filled/policy.svg?react';
import CancelIcon from '@material-design-icons/svg/filled/cancel.svg?react';
import CasinoIcon from '@material-design-icons/svg/filled/casino.svg?react';

// Configure FirebaseUI.
const uiConfig = {
    // Popup signin flow rather than redirect flow.
    signInFlow: 'popup',
    signInOptions: [
        firebase.auth.PhoneAuthProvider.PROVIDER_ID,
        firebase.auth.EmailAuthProvider.PROVIDER_ID,
        firebase.auth.GoogleAuthProvider.PROVIDER_ID,
        firebase.auth.FacebookAuthProvider.PROVIDER_ID, // Requires Facebook App ID in Firebase console
        firebaseui.auth.AnonymousAuthProvider.PROVIDER_ID
    ],
    callbacks: {
        // Avoid redirects after sign-in.
        signInSuccessWithAuthResult: () => false,
    },
};

type LoginProps = {
    reset: () => boolean;
    rollDice: () => void;
    offlineStarted: boolean;
    friend?: User;
    load: () => void;
};

export default function Login({ reset, rollDice, offlineStarted, friend, load }: LoginProps) {
    const { t } = useTranslation();
    const [userSignedIn, setUserSignedIn] = useState(false);
    const elementRef = useRef(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const { toggle } = useContext(DialogContext)!;

    useEffect(() => {
        // Get or Create a firebaseUI instance.
        const firebaseUiWidget = firebaseui.auth.AuthUI.getInstance() || new firebaseui.auth.AuthUI(firebase.auth());
        if (uiConfig.signInFlow === 'popup')
            firebaseUiWidget.reset();

        // We track the auth state to reset firebaseUi if the user signs out.
        const unregisterAuthObserver = onAuthStateChanged(firebase.auth(), (user) => {
            if (!user && userSignedIn)
                firebaseUiWidget.reset();
            setUserSignedIn(!!user);
        });

        // Render the firebaseUi Widget.
        // @ts-ignore
        firebaseUiWidget.start(elementRef.current, uiConfig);

        return () => {
            unregisterAuthObserver();
            firebaseUiWidget.reset();
        };
    }, [userSignedIn]);

    const decline = useCallback(() => {
        load()
        toggle(false)
    }, [load, toggle]);

    return (
        <section id="login">
            <div className="login-options">
                <header>
                    <button
                        aria-haspopup="menu"
                        aria-expanded={isExpanded}
                        onPointerUp={() => setIsExpanded(!isExpanded)}
                    >
                        <MenuIcon className="material-icons-svg notranslate" />
                    </button>
                    <menu>
                        {document.fullscreenEnabled ?
                            <li>
                                <ToggleFullscreen />
                            </li>
                            : null}
                        <li>
                            <a onPointerUp={(e) => { e.preventDefault(); reset(); }} href="#">
                                <RestartAltIcon className="material-icons-svg notranslate" />
                                {t('reset')}
                            </a>
                        </li>
                        <li>
                            <a href="https://github.com/ProLoser/PeaceInTheMiddleEast/issues/new" target="_blank">
                                <BugReportIcon className="material-icons-svg notranslate" />
                                {t('reportBug')}
                            </a>
                        </li>
                        <li>
                            <a href="https://github.com/ProLoser/PeaceInTheMiddleEast/" target="_blank" rel="noopener noreferrer">
                                <InfoIcon className="material-icons-svg notranslate" />
                                {t('about')}
                            </a>
                        </li>
                        <li>
                            <a href="https://github.com/ProLoser/PeaceInTheMiddleEast/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">
                                <PolicyIcon className="material-icons-svg notranslate" />
                                {t('privacyPolicy')}
                            </a>
                        </li>
                        <Version />
                    </menu>
                    <h1>{t('login', { name: friend?.name || t('online') })}</h1>
                </header>
                <div className="login-auth" ref={elementRef} />
                <div className="offline-option">
                    <p>{t(offlineStarted ? 'offlineStartedInstructions' : 'loginInstructions')}</p>
                    <button className="dialog-button" onClick={() => {
                        if (offlineStarted && !reset()) return;
                        if (friend) load();
                        if (!offlineStarted) rollDice();
                        toggle(false);
                    }}>
                        {offlineStarted ? <RestartAltIcon className="material-icons-svg notranslate" /> : <CasinoIcon className="material-icons-svg notranslate" />}
                        {t(offlineStarted ? 'resetBoard' : 'rollDice')}
                    </button>
                </div>
            </div>
            {friend ?
                <>
                    <hr />
                    <button className="dialog-button" onPointerUp={decline}>
                        <CancelIcon className="material-icons-svg notranslate" />
                        {t('decline')}
                    </button>
                </>
            :null}
        </section>
    );
}
