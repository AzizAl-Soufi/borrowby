fn heavy_grams(weights: &[u32]) -> u32 {
    let heavy: Vec<u32> = weights.iter().copied().filter(|&g| g > 1000).collect();
    heavy.iter().sum()
}

fn main() {
    println!("{}", heavy_grams(&[500, 1500]));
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

    #[test]
    fn sums_only_heavy_ones() {
        assert_eq!(heavy_grams(&[1000, 1001, 30, 4000]), 5001);
    }

    #[test]
    fn allocates_nothing() {
        let weights = vec![2000; 64];
        let before = COUNT.with(Cell::get);
        let total = heavy_grams(&weights);
        let used = COUNT.with(Cell::get) - before;
        assert_eq!(total, 128_000);
        assert_eq!(used, 0, "allocated {used} times");
    }
}
