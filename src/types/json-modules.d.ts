declare module '*.json' {
  const value: any;
  export default value;
}

declare module '../../../public/data/item-definitions.json' {
  export interface IItemTypeDefinition {
    typeId: string;
    name: string;
    iconPath: string;
  }

  const value: IItemTypeDefinition[];
  export default value;
}
