import {ReactNode} from 'react';

export type CustomMenuType = {
    onPressMenu: () => void;
    title?: string;
    isBackHidden?: boolean;
    headerAction?: ReactNode;
};
