/** Rings the owner's phone or computer when a customer leaves a request. */
export interface IOwnerAlert {
  /** What a browser needs to sign a device up for these alerts; public. */
  readonly publicKey: string;
  /** Never throws. Without `only`, every device that has alerts on. */
  ring(only?: string[]): Promise<void>;
}

/** The devices that have alerts on, each known by its push address. */
export interface IPushDevices {
  list(): Promise<string[]>;
  add(address: string): Promise<void>;
  remove(address: string): Promise<void>;
}
