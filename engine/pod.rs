// Each virtual pod has a deterministic traffic skew. Return packed CPU and MiB.
#[no_mangle]
pub extern "C" fn pod(i:i32, load:i32, replicas:i32, canary:i32, retry:i32) -> i32 {
    let spread=(i*7+load)%17-8;
    let pressure=(load*4/replicas.max(1)+spread+retry+canary*12).max(0);
    let cpu=pressure.min(100);
    let memory=90+pressure*4+canary*70;
    cpu*10000+memory
}
