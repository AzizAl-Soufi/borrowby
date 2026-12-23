fn report(out: &mut String, parcels: &[(&str, u32)]) {
    todo!()
}

fn main() {
    let mut out = String::new();
    report(&mut out, &[("CL-1", 250)]);
    print!("{out}");
}

#[cfg(test)]
mod tests {
    use super::*;

    use std::alloc::{GlobalAlloc, Layout, System};
    use std::cell::Cell;

    thread_local! {
        static COUNT: Cell<usize> = const { Cell::new(0) };
    }

    struct Counting;

    // SAFETY: every call is passed on to the system allocator unchanged.
    unsafe impl GlobalAlloc for Counting {
        unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
            let _ = COUNT.try_with(|c| c.set(c.get() + 1));
            unsafe { System.alloc(layout) }
        }
        unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
            unsafe { System.dealloc(ptr, layout) }
        }
    }

    #[global_allocator]
    static GLOBAL: Counting = Counting;

    fn run(parcels: &[(&str, u32)]) -> String {
        let mut out = String::new();
        report(&mut out, parcels);
        out
    }

    #[test]
    fn lists_each_parcel_and_the_total() {
        assert_eq!(run(&[("CL-1", 250), ("CL-2", 300)]), "CL-1 250\nCL-2 300\ntotal 550\n");
    }

    #[test]
    fn marks_heavy_parcels() {
        assert_eq!(run(&[("a", 1001)]), "a 1001 heavy\ntotal 1001\n");
    }

    #[test]
    fn a_thousand_grams_is_not_heavy() {
        assert_eq!(run(&[("a", 1000)]), "a 1000\ntotal 1000\n");
    }

    #[test]
    fn an_empty_day_has_only_the_total() {
        assert_eq!(run(&[]), "total 0\n");
    }

    #[test]
    fn replaces_old_content() {
        let mut out = String::from("stale");
        report(&mut out, &[]);
        assert_eq!(out, "total 0\n");
    }

    #[test]
    fn large_totals_do_not_overflow() {
        assert!(run(&[("a", u32::MAX), ("b", u32::MAX)]).ends_with("total 8589934590\n"));
    }

    #[test]
    fn does_not_allocate_with_enough_room() {
        let parcels = [("CL-4821", 1500), ("LOC-17", 20)];
        let mut out = String::with_capacity(200);
        let before = COUNT.with(Cell::get);
        report(&mut out, &parcels);
        let used = COUNT.with(Cell::get) - before;
        assert_eq!(used, 0, "allocated {used} times");
    }
}
