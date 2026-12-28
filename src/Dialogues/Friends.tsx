// Import FirebaseAuth and firebase.
import { useState, useCallback, useRef, ReactNode, useEffect, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChangeEventHandler, PointerEvent } from 'react';
import { formatDistance } from 'date-fns';
import { DialogContext } from '.';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/database';
import { User, Match, Modal } from '../Types';
import Avatar from '../Avatar';
import './Friends.css'
import { classes } from '../Utils';
import ToggleFullscreen from './ToggleFullscreen';
import { saveFcmToken, clearFcmToken, getFcmToken } from '../firebase.config';
import Version from './Version';
import MenuIcon from '@material-design-icons/svg/filled/menu.svg?react';
import PersonAddIcon from '@material-design-icons/svg/filled/person_add_alt_1.svg?react';
import EditIcon from '@material-design-icons/svg/filled/edit.svg?react';
import NotificationsIcon from '@material-design-icons/svg/outlined/notifications.svg?react';
import NotificationsOffIcon from '@material-design-icons/svg/filled/notifications_off.svg?react';
import NotificationsActiveIcon from '@material-design-icons/svg/filled/notifications_active.svg?react';
import CircleNotificationsIcon from '@material-design-icons/svg/filled/circle_notifications.svg?react';
import LocalIcon from '@material-design-icons/svg/filled/location_on.svg?react';
import SmartToyIcon from '@material-design-icons/svg/filled/smart_toy.svg?react';
import AutoAwesomeIcon from '@material-design-icons/svg/filled/auto_awesome.svg?react';
import RestartAltIcon from '@material-design-icons/svg/filled/restart_alt.svg?react';
import BugReportIcon from '@material-design-icons/svg/filled/bug_report.svg?react';
import InfoIcon from '@material-design-icons/svg/filled/info.svg?react';
import LogoutIcon from '@material-design-icons/svg/filled/logout.svg?react';

type Users = { [key: string]: User }

type FriendsProps = {
    user: Pick<firebase.database.DataSnapshot, 'key' | 'val'> | null;
    friend?: User;
    load: (userId?: string | false, key?: string) => void;
    reset: () => void;
    preview?: boolean;
}

type NotificationStatus = NotificationPermission | 'unsupported' | 'processing';

export default function Friends({ user, load, reset, friend, preview = false }: FriendsProps) {
    const { t } = useTranslation();
    const { toggle } = useContext(DialogContext)!;

    const searchRef = useRef<HTMLInputElement>(null);
    const fcmTokenRef = useRef<string | undefined>(undefined);
    const [users, setUsers] = useState<Users>({});
    const [previewSearch, setPreviewSearch] = useState('');
    const [isExpanded, setIsExpanded] = useState(false);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLMenuElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: globalThis.PointerEvent) => {
            if (menuButtonRef.current?.contains(event.target as Node)) return;
            if (menuRef.current?.contains(event.target as Node)) return;
            setIsExpanded(false);
        };

        if (isExpanded) {
            document.addEventListener('pointerup', handleClickOutside);
        }

        return () => {
            document.removeEventListener('pointerup', handleClickOutside);
        };
    }, [isExpanded]);

    const [matches, setMatches] = useState<firebase.database.DataSnapshot | null>(null);
    const [searchResults, setSearchResults] = useState<firebase.database.DataSnapshot | null>(null);
    const [notificationStatus, setNotificationStatus] = useState<NotificationStatus>(
        window.Notification?.permission ?? 'unsupported'
    );
    const [hasFcmToken, setHasFcmToken] = useState(false);

    useEffect(() => {
        if (!user?.key || preview) return;

        const queryMatches = firebase.database().ref(`matches/${user.key}`).orderByChild('sort').limitToLast(100);
        const matchesSubscriber = (snapshot: firebase.database.DataSnapshot) => {
            setMatches(snapshot);
            snapshot.forEach(match => {
                const userId = match.key;
                firebase.database().ref(`users/${userId}`).get().then((friend: firebase.database.DataSnapshot) => {
                    setUsers(users => ({
                        ...users,
                        [userId]: friend.val()
                    }));
                }).catch(error => {
                    console.error('Error fetching user data:', error);
                });
            })
        }
        queryMatches.on('value', matchesSubscriber);
        
        const tokensRef = firebase.database().ref(`users/${user.key}/fcmTokens`);
        const tokensSubscriber = (snapshot: firebase.database.DataSnapshot) => {
            const exists = fcmTokenRef.current && snapshot.child(fcmTokenRef.current).exists()
            setHasFcmToken(!!exists)
            setNotificationStatus(window.Notification?.permission ?? 'unsupported');
        };
        
        getFcmToken()
            .then(token => {
                fcmTokenRef.current = token;
                tokensRef.on('value', tokensSubscriber);
                
                // TODO: Disable? After 3 failed attempts, permission = 'blocked'
                // Also re-save on 'granted' in case the service worker was refreshed (e.g. version reset)
                if (token && window.Notification?.permission !== 'denied')
                    tokensRef.once('value', snapshot => snapshot.child(token).exists() || saveFcmToken())
            })
            .catch(error => {
                console.error('Error getting FCM token:', error);
            });
        
        return () => {
            tokensRef.off('value', tokensSubscriber);
            queryMatches.off('value', matchesSubscriber);
        }
    }, [user?.key, preview]);

    const onSearch: ChangeEventHandler<HTMLInputElement> = useCallback(async () => {
        if (preview) {
            setPreviewSearch(searchRef.current?.value || '');
            return;
        }
        if (searchRef.current?.value) {
            const search = searchRef.current.value
            const searchSnapshot = await firebase.database().ref('users').orderByChild('search').startAt(search.toLocaleLowerCase()).get();
            setSearchResults(searchSnapshot)
        } else {
            setSearchResults(null)
        }
    }, [preview]);

    const handleLoad = useCallback((userId: string | false) => {
        if (!user?.key || preview) return;
        load(userId, user.key);
        toggle(false);
    }, [load, user?.key, toggle, preview]);

    const handleReset = useCallback((event: PointerEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        reset();
        toggle(false);
    }, [reset, toggle]);

    if (!user) return null;

    const renderFriends: ReactNode[] = []
    const myTurnFriends: ReactNode[] = []
    const friends: string[] = []

    const NOW = new Date()

    const row = (friend: User, match?: Match) => {
        return <li key={friend.uid} className={classes({ pulsate: match?.turn === user?.key })} onPointerUp={() => handleLoad(friend.uid)}>
            <Avatar user={friend} />
            <div>
                <h3>{friend.name}</h3>
                <time>{match?.sort && formatDistance(new Date(match.sort), NOW, { addSuffix: true })}</time>
                {match?.lastMessage}
            </div>
        </li>
    }

    const searchReject = (user: User) =>
        searchRef.current?.value
        && !(new RegExp(searchRef.current?.value, 'i')).test(user.name)
        && !(new RegExp(searchRef.current?.value, 'i')).test(user.uid)

    if (preview) {
        const names = ['Alex Morgan', 'Sam Taylor', 'Jordan Lee', 'Casey Kim', 'Riley Chen', 'Avery Patel',
            'Jamie Park', 'Robin Davis', 'Charlie Reed', 'Drew Martin', 'Emery Jones', 'Cameron Bell',
            'Quinn Adams', 'Morgan Blake', 'Parker Gray', 'Taylor Brooks', 'Skyler James', 'Reese Lane',
            'Rowan Ellis', 'Hayden Cruz', 'Dakota Flynn', 'Sage Harper', 'Kendall Moore', 'Jules Stone'];
        names.forEach((name, index) => {
            if (!name.toLowerCase().includes(previewSearch.toLowerCase())) return;
            const mockFriend: User = { uid: `preview-${index}`, name, search: name.toLowerCase(), photoURL: null, language: 'en' };
            const mockMatch: Match = {
                game: '', chat: '', sort: new Date(NOW.getTime() - (index + 1) * 3600000).toISOString(),
                turn: index < 3 ? user.key || undefined : undefined,
            };
            renderFriends.push(row(mockFriend, mockMatch));
        });
    }

    matches?.forEach(match => {
        const matchData: Match = match.val()
        if (!users[match.key] || searchReject(users[match.key])) {
            return;
        }
        friends.push(match.key)
        if (matchData.turn === user?.key) {
            myTurnFriends.unshift(row(users[match.key], matchData))
        } else {
            renderFriends.unshift(row(users[match.key], matchData))
        }
    })
    searchResults?.forEach(result => {
        const resultData: User = result.val()
        if (result.key === user.key || friends.includes(result.key) || searchReject(resultData)) {
            return;
        }
        renderFriends.push(row(resultData))
    })

    const invite = (event: PointerEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        if (user.key) {
            const url = (new URL(user.key, location.href)).toString()
            const name = user.val().name
            const invitation = t('invitation', { name })
            navigator.clipboard?.writeText?.(`${invitation}: ${url}`)
            navigator.share?.({
                url,
                title: t('inviteFriend'),
                text: invitation
            }).catch((error) => {
                console.error('Error sharing:', error);
            });
        }
    }

    const handleNotificationClick = async (event: PointerEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        
        switch (notificationStatus) {
            case 'processing':
                return;
            case 'unsupported':
                alert(t('notificationsUnsupported'));
                break;
            case 'denied':
                alert(t('notificationsDenied'));
                break;
            // @ts-expect-error
            case 'granted':
                if (hasFcmToken) {
                    const confirmMessage = t('disableNotificationsConfirm');
                    if (confirm(confirmMessage)) {
                        setNotificationStatus('processing');
                        await clearFcmToken();
                        alert(t('notificationsDisabled'));
                    }
                    break;
                }
                // fall-through
            case 'default':

                setNotificationStatus('processing');
                fcmTokenRef.current = await saveFcmToken();
                if (fcmTokenRef.current) {
                    setHasFcmToken(!!fcmTokenRef.current);
                    setNotificationStatus(window.Notification?.permission ?? 'unsupported');
                    alert(t('notificationsEnabled'));
                } else {
                    alert(t('notificationsFailed'));
                }
                break;
            default:
                console.error('Unknown notification status:', notificationStatus);
                break;
        }
    }

    return <section id="friends">
        <header>
            <input name="search" ref={searchRef} type="search" autoComplete="off" placeholder={t('search')} onChange={onSearch} />
            <button
                ref={menuButtonRef}
                aria-haspopup="menu"
                aria-expanded={isExpanded}
                disabled={preview}
                onPointerUp={() => setIsExpanded(!isExpanded)}
            >
                <MenuIcon className="material-icons-svg notranslate" />
            </button>
            <menu ref={menuRef}>
                <li>
                    <a onPointerUp={invite} href="#">
                        <PersonAddIcon className="material-icons-svg notranslate" />
                        {t('addFriend')}
                    </a>
                </li>
                {document.fullscreenEnabled ?
                    <li>
                        <ToggleFullscreen />
                    </li>
                    : null}
                <li>
                    <a onPointerUp={(e) => { e.preventDefault();e.stopPropagation(); toggle(Modal.Profile); }} href="#">
                        <EditIcon className="material-icons-svg notranslate" />
                        {t('profile')}
                    </a>
                </li>
                <li>
                    <a 
                        onPointerUp={handleNotificationClick} 
                        href="#"
                        className={notificationStatus}
                    >
                        {notificationStatus === 'processing' ? (
                            <CircleNotificationsIcon className="material-icons-svg notranslate" />
                        ) : notificationStatus === 'granted' && hasFcmToken ? (
                            <NotificationsActiveIcon className="material-icons-svg notranslate" />
                        ) : notificationStatus === 'denied' || notificationStatus === 'unsupported' ? (
                            <NotificationsOffIcon className="material-icons-svg notranslate" />
                        ) : (
                            <NotificationsIcon className="material-icons-svg notranslate" />
                        )}
                        {notificationStatus === 'granted' && hasFcmToken
                            ? t('notificationsEnabled')
                            : t('enableNotifications')}
                    </a>
                </li>
                <li>
                    <a onPointerUp={handleReset} href="#">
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
                <Version />
                <li>
                    <a onPointerUp={(e) => { e.preventDefault(); firebase.auth().signOut(); }} href="#">
                        <LogoutIcon className="material-icons-svg notranslate" />
                        {t('signOut')}
                    </a>
                </li>
            </menu>
        </header>
        <ul>
            {friend ? <li onPointerUp={() => handleLoad(false)}>
                <LocalIcon className="material-icons-svg notranslate" />
                <h3>
                    {t('local')}
                </h3>
            </li> : null}
            <li className="ai-opponent" aria-disabled="true">
                <span className="ai-icon">
                    <SmartToyIcon className="material-icons-svg notranslate" />
                    <AutoAwesomeIcon className="material-icons-svg notranslate" />
                </span>
                <div>
                    <h3>{t('aiOpponent')}</h3>
                    <time>{t('aiComingSoon')}</time>
                </div>
            </li>
            {[...myTurnFriends, ...renderFriends]}
        </ul>
    </section>
}
