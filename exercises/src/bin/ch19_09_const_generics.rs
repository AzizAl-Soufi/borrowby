struct Window<const N: usize> {
    data: [u32; N],
    next: usize,
}

impl<const N: usize> Window<N> {
    const fn new() -> Self {
        Window { data: [0; N], next: 0 }
    }

    fn push(&mut self, value: u32) {
        self.data[self.next] = value;
        self.next += 1;
    }

    fn sum(&self) -> u32 {
        self.data.iter().sum()
    }
}

fn main() {
    let mut w: Window<3> = Window::new();
    for v in [1, 2, 3, 4] {
        w.push(v);
    }
    println!("{}", w.sum());
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn partial_window() {
        let mut w: Window<4> = Window::new();
        w.push(5);
        w.push(6);
        assert_eq!(w.sum(), 11);
    }

    #[test]
    fn oldest_is_replaced() {
        let mut w: Window<2> = Window::new();
        for v in 1..=5 {
            w.push(v);
        }
        assert_eq!(w.sum(), 9);
    }

    #[test]
    fn can_be_a_constant() {
        const EMPTY: Window<8> = Window::new();
        assert_eq!(EMPTY.sum(), 0);
    }
}
