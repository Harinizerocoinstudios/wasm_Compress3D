// This tells TypeScript that anything in the pkg folder is a valid module
declare module "*/pkg/drone_processor.js" {
    export default function init(): Promise<void>;
    export function process_step_to_mesh(data: Uint8Array): any;
}