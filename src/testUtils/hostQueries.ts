import type {JSXElementConstructor} from 'react';
import {screen} from '@testing-library/react-native';

type HostType = string | (JSXElementConstructor<never> & {displayName?: string});
type HostNode = {
  type: unknown;
  props: Record<string, any>;
  children: unknown[];
};

// Composite React Native components render as differently named host nodes.
const HOST_NAMES: Record<string, string> = {
  Switch: 'RCTSwitch',
  ScrollView: 'RCTScrollView',
  FlatList: 'RCTScrollView',
};

const typeName = (type: HostType) => {
  const name = typeof type === 'string' ? type : type.displayName || type.name;
  return (name && HOST_NAMES[name]) || name;
};

const isNode = (value: unknown): value is HostNode =>
  Boolean(value) && typeof value === 'object' && 'children' in (value as object);

const collect = (node: HostNode, matches: (node: HostNode) => boolean) => {
  const found: HostNode[] = matches(node) ? [node] : [];
  node.children.filter(isNode).forEach(child => {
    found.push(...collect(child, matches));
  });
  return found;
};

const findAll = (matches: (node: HostNode) => boolean) =>
  collect(screen.container as unknown as HostNode, matches);

const one = (nodes: HostNode[], description: string) => {
  if (nodes.length !== 1) {
    throw new Error(`Expected one element ${description}, found ${nodes.length}`);
  }
  return nodes[0] as any;
};

// RNTL 14 only renders host elements and dropped the UNSAFE_* queries, so
// these helpers look host nodes up by their component name instead.
export const getAllByType = (type: HostType): any[] =>
  findAll(node => node.type === typeName(type));

export const getByType = (type: HostType): any =>
  one(getAllByType(type), `of type ${typeName(type)}`);

export const getByProps = (props: Record<string, unknown>): any =>
  one(
    findAll(node =>
      Object.entries(props).every(
        ([key, value]) => JSON.stringify(node.props[key]) === JSON.stringify(value),
      ),
    ),
    'matching props',
  );
