fn run(script: &str) -> String {
    todo!()
}

fn main() {
    println!("{}", run("SET CL-4821 sorted\nUNDO\nGET CL-4821"));
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sets_and_reads() {
        assert_eq!(run("SET a x\nGET a"), "OK\nx");
    }

    #[test]
    fn undo_restores_the_earlier_status() {
        assert_eq!(run("SET a x\nSET a y\nUNDO\nGET a"), "OK\nOK\nOK\nx");
    }

    #[test]
    fn undo_of_a_first_set_removes_the_code() {
        assert_eq!(run("SET a x\nUNDO\nGET a"), "OK\nOK\nerror");
    }

    #[test]
    fn undo_brings_back_a_deleted_code() {
        assert_eq!(run("SET a x\nDEL a\nUNDO\nGET a"), "OK\nOK\nOK\nx");
    }

    #[test]
    fn goes_back_several_changes() {
        let got = run("SET a 1\nSET b 2\nSET a 3\nUNDO\nUNDO\nGET a\nGET b");
        assert_eq!(got, "OK\nOK\nOK\nOK\nOK\n1\nerror");
    }

    #[test]
    fn nothing_to_undo_is_an_error() {
        assert_eq!(run("UNDO\nSET a x\nUNDO\nUNDO"), "error\nOK\nOK\nerror");
    }

    #[test]
    fn failed_commands_are_not_recorded() {
        assert_eq!(run("SET a x\nDEL b\nSET a\nUNDO\nGET a"), "OK\nerror\nerror\nOK\nerror");
    }
}
